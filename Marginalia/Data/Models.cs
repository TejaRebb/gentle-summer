// ***********************************************************************
// <copyright file="Models.cs" company="TJX">
// Copyright (c) TJX. All rights reserved.
// </copyright>
// ***********************************************************************

namespace Marginalia.Data;

public sealed class AppState
{
    public required string Key { get; set; }

    public string Json { get; set; } = "{}";

    public DateTimeOffset Updated { get; set; }
}

public sealed class Notebook
{
    public required string Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Emoji { get; set; } = string.Empty;

    public long Created { get; set; }
}

public sealed class Note
{
    public required string Id { get; set; }

    public string NotebookId { get; set; } = "inbox";

    public string Title { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public bool Pinned { get; set; }

    public List<string> Tags { get; set; } = [];

    public long Created { get; set; }

    public long Updated { get; set; }
}

public sealed class TaskItem
{
    public required string Id { get; set; }

    public string Text { get; set; } = string.Empty;

    public long? Due { get; set; }

    public bool Remind { get; set; }

    public int Pri { get; set; } = 1;

    public List<string> Tags { get; set; } = [];

    public bool Done { get; set; }

    public long? DoneAt { get; set; }

    public long Created { get; set; }

    public bool Notified { get; set; }
}

public sealed record ImportPayload(List<Notebook>? Notebooks, List<Note>? Notes, List<TaskItem>? Tasks);
