// ***********************************************************************
// <copyright file="ApiEndpoints.cs" company="TJX">
// Copyright (c) TJX. All rights reserved.
// </copyright>
// ***********************************************************************

using Marginalia.Data;
using Microsoft.EntityFrameworkCore;

namespace Marginalia.Endpoints;

public static class ApiEndpoints
{
    public static void MapMarginaliaApi(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/state", async (AppDbContext db) =>
            await db.State.FindAsync("main") is { } s
                ? Results.Text(s.Json, "application/json")
                : Results.NoContent());

        app.MapPut("/api/state", async (HttpRequest req, AppDbContext db) =>
        {
            using var reader = new StreamReader(req.Body);
            var json = await reader.ReadToEndAsync();
            try { using var _ = System.Text.Json.JsonDocument.Parse(json); }
            catch (System.Text.Json.JsonException) { return Results.BadRequest(); }

            var s = await db.State.FindAsync("main");
            if (s is null) db.State.Add(new AppState { Key = "main", Json = json, Updated = DateTimeOffset.UtcNow });
            else { s.Json = json; s.Updated = DateTimeOffset.UtcNow; }
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        var notes = app.MapGroup("/api/notes");

        notes.MapGet("/", async (AppDbContext db) =>
            await db.Notes.AsNoTracking().OrderByDescending(n => n.Pinned).ThenByDescending(n => n.Updated).ToListAsync());

        notes.MapGet("/{id}", async (string id, AppDbContext db) =>
            await db.Notes.FindAsync(id) is { } n ? Results.Ok(n) : Results.NotFound());

        notes.MapPut("/{id}", async (string id, Note input, AppDbContext db) =>
        {
            if (id != input.Id)
            {
                return Results.BadRequest("Id mismatch.");
            }

            var existing = await db.Notes.FindAsync(id);
            if (existing is null)
            {
                db.Notes.Add(input);
            }
            else
            {
                db.Entry(existing).CurrentValues.SetValues(input);
                existing.Tags = input.Tags;
            }

            await db.SaveChangesAsync();
            return Results.Ok(input);
        });

        notes.MapDelete("/{id}", async (string id, AppDbContext db) =>
            await db.Notes.Where(n => n.Id == id).ExecuteDeleteAsync() > 0 ? Results.NoContent() : Results.NotFound());

        var tasks = app.MapGroup("/api/tasks");

        tasks.MapGet("/", async (AppDbContext db) =>
            await db.Tasks.AsNoTracking().OrderBy(t => t.Done).ThenBy(t => t.Due).ToListAsync());

        tasks.MapGet("/{id}", async (string id, AppDbContext db) =>
            await db.Tasks.FindAsync(id) is { } t ? Results.Ok(t) : Results.NotFound());

        tasks.MapPut("/{id}", async (string id, TaskItem input, AppDbContext db) =>
        {
            if (id != input.Id)
            {
                return Results.BadRequest("Id mismatch.");
            }

            var existing = await db.Tasks.FindAsync(id);
            if (existing is null)
            {
                db.Tasks.Add(input);
            }
            else
            {
                db.Entry(existing).CurrentValues.SetValues(input);
                existing.Tags = input.Tags;
            }

            await db.SaveChangesAsync();
            return Results.Ok(input);
        });

        tasks.MapDelete("/{id}", async (string id, AppDbContext db) =>
            await db.Tasks.Where(t => t.Id == id).ExecuteDeleteAsync() > 0 ? Results.NoContent() : Results.NotFound());

        // One-time migration from the localStorage "Export JSON" file.
        app.MapPost("/api/import", async (ImportPayload payload, AppDbContext db) =>
        {
            var notebookIds = await db.Notebooks.Select(b => b.Id).ToHashSetAsync();
            var noteIds = await db.Notes.Select(n => n.Id).ToHashSetAsync();
            var taskIds = await db.Tasks.Select(t => t.Id).ToHashSetAsync();

            var newNotebooks = (payload.Notebooks ?? []).Where(b => !notebookIds.Contains(b.Id)).ToList();
            var newNotes = (payload.Notes ?? []).Where(n => !noteIds.Contains(n.Id)).ToList();
            var newTasks = (payload.Tasks ?? []).Where(t => !taskIds.Contains(t.Id)).ToList();

            db.Notebooks.AddRange(newNotebooks);
            db.Notes.AddRange(newNotes);
            db.Tasks.AddRange(newTasks);
            await db.SaveChangesAsync();

            return Results.Ok(new { notebooks = newNotebooks.Count, notes = newNotes.Count, tasks = newTasks.Count });
        });
    }
}
