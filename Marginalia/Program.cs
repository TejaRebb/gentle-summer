// ***********************************************************************
// <copyright file="Program.cs" company="TJX">
// Copyright (c) TJX. All rights reserved.
// </copyright>
// ***********************************************************************

using Marginalia.Data;
using Marginalia.Endpoints;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Marginalia")));

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreatedAsync();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapMarginaliaApi();

app.MapFallbackToFile("index.html");

await app.RunAsync();