# gentle summer

A personal notebook for tasks, notes, travel, watchlists and finances. The browser runs vanilla JavaScript. ASP.NET Core 10 serves the app and saves one shared document in SQLite.

## Run locally

Install the .NET 10 SDK, then run these commands from the repository root.

```sh
cd Marginalia
dotnet run --launch-profile http
```

Open [localhost:5182](http://localhost:5182/). The first launch creates a local database with sample data. The app requires no frontend build or API keys.

Keep the server local. It has no sign-in or user separation. Everyone with access to the server shares its data. The Vault is unfinished. Do not enter secrets. Catalogue and map views can send titles and locations to external services.

## Work on a branch

Fork this repository on GitHub, then replace YOUR-USERNAME with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/gentle-summer.git
cd gentle-summer
git remote add upstream https://github.com/mattaparthikp/gentle-summer.git
git switch -c feature/my-change
```

After editing, review the changes and push your branch to your fork.

```sh
git add -p
git status
git commit -m "Describe the change"
git push -u origin feature/my-change
```

Add new files by name before committing. Open a pull request against `mattaparthikp/gentle-summer` on `main`. Collaborators with write access can clone the original repository and skip the fork and upstream steps.

## Current checkpoint

See the [integration report](04-integrations-status.md) and [rebuild notes](rebuild-notes.md) for implemented behavior, upcoming screens and known issues. The picker startup exception is intentional for source parity. The older README under wwwroot describes a previous version.

## Browser checks

The tests require Node.js, npm, the sqlite3 CLI and the .NET 10 SDK. From the repository root run

```sh
npm install
npx playwright install chromium
cd Marginalia
dotnet build
node ../verify-pickers.mjs
node ../verify04.mjs
node ../verify04-app.mjs
node ../verify04-extra.mjs
```

The integration checks simulate external responses and use isolated test data.
