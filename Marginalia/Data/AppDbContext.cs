// ***********************************************************************
// <copyright file="AppDbContext.cs" company="TJX">
// Copyright (c) TJX. All rights reserved.
// </copyright>
// ***********************************************************************

using Microsoft.EntityFrameworkCore;

namespace Marginalia.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Notebook> Notebooks => Set<Notebook>();

    public DbSet<Note> Notes => Set<Note>();

    public DbSet<TaskItem> Tasks => Set<TaskItem>();

    public DbSet<AppState> State => Set<AppState>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AppState>(e =>
        {
            e.ToTable("AppState");
            e.HasKey(s => s.Key);
            e.Property(s => s.Key).HasMaxLength(64);
        });

        modelBuilder.Entity<Notebook>(e =>
        {
            e.ToTable("Notebooks");
            e.HasKey(b => b.Id);
            e.Property(b => b.Id).HasMaxLength(32);
            e.Property(b => b.Name).HasMaxLength(200);
            e.Property(b => b.Emoji).HasMaxLength(16);
        });

        modelBuilder.Entity<Note>(e =>
        {
            e.ToTable("Notes");
            e.HasKey(n => n.Id);
            e.Property(n => n.Id).HasMaxLength(32);
            e.Property(n => n.NotebookId).HasMaxLength(32);
            e.HasIndex(n => n.NotebookId);
            e.Property(n => n.Title).HasMaxLength(500);
            e.HasIndex(n => n.Updated);
        });

        modelBuilder.Entity<TaskItem>(e =>
        {
            e.ToTable("Tasks");
            e.HasKey(t => t.Id);
            e.Property(t => t.Id).HasMaxLength(32);
            e.Property(t => t.Text).HasMaxLength(1000);
            e.HasIndex(t => new { t.Done, t.Due });
        });
    }
}
