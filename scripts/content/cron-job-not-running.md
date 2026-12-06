![Illustration of a five-ring cron schedule clock with one failed segment linked to an empty terminal window](https://www.byteverse.fyi/blog/cron-job-not-running/cron-job-not-running-hero.webp "Cron fails silently. The first job is figuring out where it failed.")

Your crontab line looks right. You saved it and waited, and nothing happened. There's no output, no error and no email. The script runs perfectly when you type it into a terminal, which makes things more confusing.

Cron problems feel random because cron fails silently by design. It doesn't print to your terminal, and it doesn't use your shell's environment. Depending on the distribution, it may not even write to the log file you're checking. Most guides hand you a list of ten things to try. This one shows you how to find out which problem you have first, so you only fix that.

The guide covers the standard Linux cron implementations (Debian/Ubuntu's `cron` package and `cronie` on Red Hat–family systems). It also covers the places cron behaves differently: WSL, Docker containers and macOS.

## Why cron jobs don't run: the short answer

A cron job that "doesn't run" almost always falls into one of two groups:

- **Cron never started the job.** The daemon isn't running, the entry is in the wrong crontab, the schedule doesn't mean what you think, or cron is ignoring a broken crontab file.
- **Cron started the job, but it failed.** Usually the command can't be found because cron's `PATH` is minimal. Other common causes are unescaped `%` signs, relative paths, missing permissions, or environment variables that exist only in your interactive shell.

The logs tell you which group you're in. Start there.

## Step 1: Check whether cron started the job at all

When cron starts a job, it logs a line containing `CMD (...)` with the command it ran. If that line exists for your job at the expected minute, cron did its part and the problem is inside the job. If no such line appears, cron never started it.

Where that log lives depends on your system:

```bash
# Any systemd-based distro: works even when /var/log/syslog doesn't exist
journalctl -u cron --since "1 hour ago"      # Debian, Ubuntu
journalctl -u crond --since "1 hour ago"     # RHEL, Fedora, Rocky, Alma (cronie)

# Systems running rsyslog (common on Ubuntu)
grep CRON /var/log/syslog

# Red Hat–family systems with a traditional syslog setup
sudo tail -n 50 /var/log/cron
```

That first command matters more than many guides admit. Debian 12's release notes say the `rsyslog` package is no longer needed on most systems, because systemd's journal handles logging. On a minimal Debian install, `grep CRON /var/log/syslog` can return "No such file or directory". It's tempting to read that as "cron isn't logging", but the logs are simply in the journal (Debian 12 release notes, §5.1.7).

By default, Debian's cron logs the start of each job. It does not log the end or the exit status. The `-L` option adds those: `-L 15` logs start, end, failures and PIDs (`cron(8)`, Debian). On Debian you set extra daemon options in `/etc/default/cron`. A `CMD` line therefore proves the job started, not that it succeeded.

![Decision flowchart: if cron logged the job, check environment, percent signs, paths, permissions and overlap; if not, check the daemon, crontab location, schedule and file validity](https://www.byteverse.fyi/blog/cron-job-not-running/cron-troubleshooting-decision-flow.webp "Start with the logs: they decide which branch you troubleshoot.")

Now follow the branch that matches what you saw.

## Branch A: Cron never started the job

### 1. The cron daemon isn't running

Check it with your init system:

```bash
systemctl status cron      # Debian, Ubuntu
systemctl status crond     # RHEL, Fedora, Arch (cronie)
pgrep -a cron              # Works anywhere; shows the process if it exists
```

If the daemon is stopped, `sudo systemctl enable --now cron` (or `crond`) starts it now and on every boot. If `pgrep` returns nothing and `systemctl` reports no such unit, cron probably isn't installed. Minimal server images and most container base images ship without it. Install the `cron` package on Debian/Ubuntu or `cronie` on Red Hat–family systems.

You do not need to restart cron after running `crontab -e`. Cron checks the modification time of its spool directory every minute and reloads crontabs that changed (`cron(8)`). Restarting is harmless, but it won't fix anything.

### 2. The job is in a different crontab than you think

Every user has a separate crontab, and root's is separate from yours. A job added with `sudo crontab -e` runs as root and lives in root's crontab. It won't show up in `crontab -l` when you run that as your own user. Check all the likely places:

```bash
crontab -l                    # your crontab
sudo crontab -l               # root's crontab
sudo crontab -l -u deploy     # another user's crontab
cat /etc/crontab              # the system crontab (has a user field)
ls -l /etc/cron.d/            # drop-in system crontabs (also have a user field)
```

Never edit files under `/var/spool/cron/crontabs` directly. The man page says to always go through the `crontab` command, which validates the file and updates the modification time that cron watches.

Also check `/etc/cron.allow` and `/etc/cron.deny`. If `cron.allow` exists, only the users listed in it may use crontab. If only `cron.deny` exists, everyone except the listed users may. When both exist, `cron.allow` wins (`crontab(1)`).

### 3. The schedule doesn't mean what you think

Many "it never runs" reports turn out to be "it runs, just not when I expected." Three traps cause most of them.

The day fields use OR, not AND. If you restrict both day-of-month and day-of-week, cron runs the job when either one matches. The man page's own example, `30 4 1,15 * 5`, runs at 4:30 on the 1st and 15th of each month plus every Friday, not only on Fridays that fall on the 1st or 15th (`crontab(5)`). "First Monday of the month" can't be expressed with the day fields alone. A common pattern is to schedule every Monday and test the date inside the command.

The timezone is the server's, not yours. Cron uses the system timezone, so a VPS set to UTC will run `0 9 * * *` at 09:00 UTC. Check it with `timedatectl`. `cronie` supports a `CRON_TZ` variable for per-crontab timezones (`cronie crontab(5)`). Debian's `cron(8)` states that it handles tasks in a single timezone. Don't assume `CRON_TZ` works there without testing it.

Daylight saving time skips or repeats an hour. Debian's cron documents special handling here. When clocks move forward by less than three hours, jobs scheduled in the skipped time run soon after the change. When clocks move back, jobs in the repeated hour are not run twice. Jobs with a wildcard in the minute or hour field simply follow the new time (`cron(8)`). Avoid scheduling critical jobs between 01:00 and 03:00 local time on servers that observe DST.

To check the expression itself, paste it into the [ByteVerse Cron Expression Generator](/tools/cron-expression-generator). It translates the five fields into plain English, so you can confirm that `*/15 9-17 * * 1-5` really means "every 15 minutes, 9 AM through 5 PM, Monday to Friday." It won't tell you why a job failed. It catches the most common error, though: a schedule that's valid but wrong.

### 4. Cron is ignoring a broken crontab file

Two rules catch people out because nothing on screen tells you they were broken:

- **Every entry must end with a newline.** If the last line of a crontab ends at end-of-file without a newline, cron treats the file as at least partially broken and writes a warning to the system log (`crontab(5)`, Diagnostics). This mostly bites files written by scripts or copied into `/etc/cron.d`. Editors used through `crontab -e` usually add the newline. Fix it by making sure the file ends with an empty line.
- **Variables in crontab are not expanded.** `PATH=$HOME/bin:$PATH` sets `PATH` to the literal string `$HOME/bin:$PATH`. The man page states that values are not parsed for variable substitution or tilde expansion. Write out full paths instead.

Files in `/etc/cron.d` have extra rules on Debian and Ubuntu. They must be owned by root and must not be writable by group or others. Each line needs a user field between the schedule and the command. They must not inherit variables from `/etc/crontab`. Their names must contain only letters, digits, underscores and hyphens. A file called `backup.cron` or `db-backup.sh` is silently ignored because of the dot (`cron(8)`, Debian). The same naming rule applies to scripts in `/etc/cron.daily`, `/etc/cron.weekly` and the other directories run by `run-parts`, which must also be executable (`run-parts(8)`). You can check what will run:

```bash
run-parts --test /etc/cron.daily   # lists the scripts run-parts would execute
```

If your script isn't listed, rename it (drop the extension) or fix its permissions with `sudo chmod 755`.

## Branch B: Cron started the job, but it failed

### 5. Cron's environment is not your shell's environment

This is the classic "works manually, fails in cron" cause. Cron gives each job a small environment. `SHELL` is `/bin/sh` (on newer Debian, `/usr/bin/sh`). `HOME` and `LOGNAME` come from `/etc/passwd`. `PATH` is much shorter than the one in your terminal (`crontab(5)`). Nothing from your `.bashrc`, `.profile`, `nvm`, `pyenv`, `conda` or virtualenv setup is loaded. That's why `node`, `python3` from `/usr/local/bin`, `docker-compose` or `aws` can be "not found" under cron while working fine in your terminal.

Don't guess at the differences. Capture them:

```bash
# 1. Add this temporary line with crontab -e
* * * * * env > "$HOME/cron-env.txt" 2>&1

# 2. Wait one minute, then capture your interactive environment
env > "$HOME/shell-env.txt"

# 3. Remove the temporary crontab line, then compare
diff <(sort "$HOME/cron-env.txt") <(sort "$HOME/shell-env.txt")
```

`$HOME` works in the command part of the line because `/bin/sh` runs that part and expands it. Only the variable-assignment lines in a crontab skip expansion. If you'd rather compare visually, paste both files into the [ByteVerse Diff Checker](/tools/diff-checker). Environment dumps can contain secrets such as tokens and keys, so redact them before pasting into any tool, and delete both files afterwards.

You can fix this in three ways, from most to least robust:

- Use absolute paths in the job and the script: `/usr/local/bin/node`, `/home/alice/app/.venv/bin/python`. Find them with `command -v node`.
- Set `PATH` explicitly at the top of the crontab, written out in full:

```bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
```

- Load the environment inside the script, for example by sourcing a dedicated env file (`. /home/alice/app/.env.cron`). Avoid sourcing your whole `.bashrc`. Many distributions' `.bashrc` files exit early when the shell isn't interactive, so the line does nothing.

Watch for bash-only syntax too. If the crontab line itself uses `[[ ]]`, `source` or brace expansion, `/bin/sh` (often `dash` on Debian/Ubuntu) will reject it. Either set `SHELL=/bin/bash` at the top of the crontab or move the logic into a script with a `#!/bin/bash` shebang.

To reproduce cron's conditions without waiting for the schedule, run the script with a stripped environment:

```bash
env -i HOME="$HOME" LOGNAME="$USER" SHELL=/bin/sh PATH=/usr/bin:/bin \
  /bin/sh -c '/home/alice/bin/backup.sh'
```

This doesn't exactly match cron, but it surfaces most missing-variable and missing-binary failures in seconds. If you use the `PATH` from your `cron-env.txt` dump instead of the one shown, it's even closer.

![Comparison of a full interactive shell environment with a long PATH against cron's minimal environment with a short PATH](https://www.byteverse.fyi/blog/cron-job-not-running/cron-vs-shell-environment-path.webp "Cron does not load your shell profile, so PATH and variables are much shorter.")

### 6. Unescaped percent signs cut your command short

In a crontab, `%` is special. Cron treats the first unescaped `%` as the end of the command, and everything after it is sent to the command's standard input (`crontab(5)`). Date-stamped filenames are the usual victim:

```bash
# Broken: cron sees the command as "tar czf /backups/site-$(date +"
0 2 * * * tar czf /backups/site-$(date +%F).tar.gz /var/www

# Fixed: escape every %
0 2 * * * tar czf /backups/site-$(date +\%F).tar.gz /var/www
```

A cleaner option is to move anything with `%` into a script. The rule only applies to the crontab line, not to scripts that cron calls.

### 7. Relative paths and the working directory

Cron starts jobs in the user's home directory, not in the folder where your script lives. A script that opens `config.json` or writes to `./logs/` will look in `$HOME`. Either use absolute paths or change directory explicitly at the top of the script:

```bash
#!/bin/bash
cd "$(dirname "$0")" || exit 1
```

### 8. Permissions, shebangs and Windows line endings

If cron runs the script directly (`/home/alice/bin/backup.sh`), the file needs the execute bit (`chmod +x`) and a valid shebang line. If you edited the script on Windows, it may have CRLF line endings. The kernel then looks for an interpreter literally called `bash\r`, and the job fails with a "bad interpreter" error that you'll only see if you log output (next section). Check with `file backup.sh`. It reports "with CRLF line terminators" when this is the issue. Convert with `dos2unix backup.sh`, or keep a backup and run `sed -i.bak 's/\r$//' backup.sh`.

Also remember which user runs the job. A root job can write to `/var/log`; a user job can't. A user job may not be able to read files owned by root or another account.

### 9. Overlapping runs

Cron starts a job on schedule whether or not the previous run has finished. A five-minute job that sometimes takes seven minutes will eventually run twice at once, which corrupts files or locks databases. Wrap long jobs in `flock` so that a new run exits if the previous one still holds the lock (`flock(1)`):

```bash
*/5 * * * * /usr/bin/flock -n /tmp/sync.lock /home/alice/bin/sync.sh
```

## Make failures visible: log every job's output

By default, cron emails a job's output to the crontab owner or the `MAILTO` address. Most modern machines have no mail transfer agent, so the output is effectively lost. Redirect it to a file instead:

```bash
MAILTO=""
15 3 * * * /home/alice/bin/backup.sh >> /home/alice/logs/backup.log 2>&1
```

`2>&1` sends errors to the same file. Without it, you capture normal output and lose the error messages you actually need. For anything important, have the script log a timestamp and its exit status, so a missing entry in the log stands out. Make sure the log directory exists and is writable by the user that runs the job. Otherwise the redirect fails before the script even starts.

## Platform-specific causes

### WSL (Windows Subsystem for Linux)

On WSL distributions without systemd, nothing starts the cron daemon, so jobs never run. You have two options:

- **Enable systemd.** Add a `[boot]` section with `systemd=true` to `/etc/wsl.conf`, run `wsl.exe --shutdown` from PowerShell, and reopen the distribution. This requires WSL 0.67.6 or later (Microsoft Learn: systemd in WSL). Then enable cron with `sudo systemctl enable --now cron`. Our [Linux and WSL setup guide](/blog/linux-wsl-setup-guide-2026-windows-developers) walks through the systemd step.
- **Use a boot command.** The `[boot]` section also accepts `command = service cron start`, which runs as root whenever the distribution starts (Microsoft Learn: WSL configuration).

There's a catch that no setting removes: cron only runs while the WSL instance is running. WSL shuts down idle instances, and Microsoft notes that systemd services do not keep the instance alive. For a job that must run whether or not you have a terminal open, use Windows Task Scheduler (which can call `wsl.exe`) or a real Linux host.

### Docker containers

Containers usually run a single process and have no init system, so the cron daemon isn't running unless your entrypoint starts it. Many base images don't include cron at all. If you do run cron inside a container, run it in the foreground (`cron -f` on Debian-based images) as the container's main process, so the container stays alive and restarts with it.

The second trap: jobs don't inherit the container's environment. Variables passed with `docker run -e` or Compose `environment:` are visible to the container's main process. Cron builds each job's environment from its own defaults and the crontab, so those variables are missing. Write the values you need into a file the job sources, or put them in the crontab explicitly. Keep secrets out of image layers when you do.

For many workloads, a better design is to skip cron inside the container. Trigger a short-lived container on a schedule from the host, from Kubernetes CronJobs or from your platform's scheduler. Our [Docker for beginners guide](/blog/docker-for-beginners-2026-guide) covers the container basics behind this.

### macOS

macOS still ships cron, but privacy protections can block jobs that touch Desktop, Documents, external drives or other protected locations. The symptom is "Operation not permitted" in your job's log. A widely reported workaround on Apple's Developer Forums is to add `/usr/sbin/cron` under System Settings → Privacy & Security → Full Disk Access. Some users report that the interpreter the job calls, such as Python, needs access too. Others report that it didn't help for certain folders. This is community-reported behavior, not a documented Apple guarantee. Full Disk Access is broad, so grant it only to binaries you trust. For new scheduled tasks on a Mac, Apple's native scheduler is `launchd` (`launchctl` with a property list file), and it's generally the more reliable choice (Apple Support: control access to files and folders).

## Should you switch to a systemd timer?

If you're on a systemd-based Linux server and keep fighting cron, a systemd timer solves several of the problems above at once. Output goes to the journal automatically (`journalctl -u backup.service`). `systemctl list-timers` shows the last and next run times. `Persistent=true` runs a job that was missed while the machine was off once it boots (`systemd.timer`). `OnCalendar=` expressions can be checked with `systemd-analyze calendar "Mon *-*-* 09:00"` (`systemd.time`).

![Comparison of cron and systemd timers across logging, missed runs, overlap protection, environment and portability](https://www.byteverse.fyi/blog/cron-job-not-running/cron-vs-systemd-timer-comparison.webp "Cron wins on portability. Systemd timers win on visibility and catch-up runs.")

| | cron | systemd timer |
|---|---|---|
| Setup effort | One line | Two unit files (`.service` + `.timer`) |
| Logging | Mail or manual redirect | Journal, automatic |
| Missed runs while powered off | Skipped | Can catch up with `Persistent=true` |
| Overlap | Needs `flock` | A service unit won't start a second copy while one is active |
| Portability | Almost every Unix-like system, including macOS | systemd Linux only |

Cron is still the right tool for simple, portable jobs, and for the many hosting panels and containers that expect it. Timers are worth adopting for production jobs on systemd hosts where missed runs and visibility matter. If your scheduling lives inside an automation platform, our [n8n Schedule Trigger guide](/blog/n8n-schedule-trigger-guide) covers that tool's own timezone and cron behavior.

## Cron troubleshooting table

| Symptom | Likely cause | Recommended fix |
|---|---|---|
| No `CMD` line in logs at all | Daemon stopped or not installed | `systemctl enable --now cron` / install `cron` or `cronie` |
| `grep CRON /var/log/syslog`: file not found | Journald-only system (e.g. Debian 12) | `journalctl -u cron` |
| Job not in `crontab -l` | Added to root's or another user's crontab | `sudo crontab -l`, check `/etc/crontab` and `/etc/cron.d` |
| File in `/etc/cron.d` ignored | Dot in filename, wrong owner or permissions, missing user field | Rename without dots, `chown root:root`, `chmod 644`, add the user field |
| Script in `cron.daily` never runs | Not executable or has an extension | `chmod 755`, drop the `.sh`, confirm with `run-parts --test` |
| Last entry never runs | No newline at end of file | End the crontab with an empty line |
| Runs on unexpected days | Both day fields set (OR logic) | Use one day field. Test the date inside the script |
| Runs at the wrong hour | Server timezone differs from yours | Check `timedatectl`, adjust or use `CRON_TZ` on `cronie` |
| `command not found` | Minimal cron `PATH` | Absolute paths or a full `PATH=` line |
| Command cut off, odd stdin | Unescaped `%` | Escape as `\%` or move to a script |
| Works in terminal, fails silently | Missing env vars, relative paths | Dump and diff `env`, `cd` in script, source an env file |
| "bad interpreter" | CRLF line endings or a bad shebang | `dos2unix`, fix the shebang |
| Duplicate or overlapping runs | Job longer than its interval | `flock -n` |
| Nothing runs in WSL | Daemon not started | Enable systemd or use a `[boot]` command |
| Jobs in Docker lack env vars | Cron doesn't inherit the container env | Write vars to a sourced file |
| "Operation not permitted" on macOS | Privacy protections | Full Disk Access for cron (workaround) or `launchd` |

## How to confirm the fix worked

Don't wait until 3 AM to find out. Temporarily schedule the job for two minutes from now, or every minute (`* * * * *`), with output redirected to a log. Then confirm three things. The log shows a `CMD` line at the right minute. Your output log has fresh content with no errors. The job's real effect happened (the file was written, the backup exists, the API received the call). Then restore the real schedule and remove the test line. If you added `-L 15` to cron's options, the log will also record the exit status, which is the clearest confirmation that the job succeeded.

## Frequently asked questions

### How do I check if cron is running?

Run `systemctl status cron` on Debian or Ubuntu, or `systemctl status crond` on RHEL, Fedora and Arch. On systems without systemd, `pgrep -a cron` shows the daemon process if it exists.

### Where are cron logs on Ubuntu and Debian?

On systemd systems, use `journalctl -u cron`. If `rsyslog` is installed, which is common on Ubuntu, cron lines also appear in `/var/log/syslog`. Debian 12 doesn't need `rsyslog`, so that file may not exist. Red Hat–family systems traditionally log to `/var/log/cron`.

### Do I need to restart cron after editing crontab?

No. Cron checks for changed crontabs every minute and reloads them automatically, as long as you edit through `crontab -e`. Editing `/etc/crontab` and `/etc/cron.d` files is also detected.

### Why does my Python script run manually but not from cron?

Usually cron is calling a different Python, or the script can't find its virtual environment, packages or relative files. Call the interpreter by its absolute path (for example, the `python` inside your venv's `bin` folder), use absolute file paths, and redirect output to a log to see the actual traceback.

### What user does a cron job run as?

A job in a user's crontab runs as that user. Jobs in `/etc/crontab` and `/etc/cron.d` run as the user named in the sixth field of each line.

### Why does my cron job run twice?

Common reasons are the same job existing in two crontabs (yours and root's), two cron daemons installed, a job that takes longer than its interval, or a DST change. Search every crontab for the command and protect long jobs with `flock -n`.

### Can cron run a job every 30 seconds?

Not directly. Cron's smallest unit is one minute. Workarounds include two entries where one sleeps 30 seconds first, or a systemd timer, which supports finer intervals.

## The bottom line

Most cron failures come down to two facts: cron fails silently, and it runs your command in a stripped-down world. Once you check the log to see whether cron fired the job, you know which half of the problem to work on. Most "fired but failed" cases come down to `PATH`, `%`, relative paths or missing variables, and all of them show up once you redirect output to a log. Make that redirect a habit on every job you write. The next failure will then show you its cause in the log.

## References

| Publisher | Page | What it verifies |
|---|---|---|
| Debian | `crontab(5)`, cron 3.0pl1 | Default env vars, no variable expansion, `%` handling, day-field OR rule, `@reboot`, trailing newline requirement |
| Debian | `cron(8)` | Auto-reload, DST handling, `-L` log levels, `/etc/cron.d` ownership and naming rules, single-timezone note |
| Debian | `crontab(1)` | `cron.allow` / `cron.deny` precedence |
| Debian | `run-parts(8)` | Filename rules, `--test` |
| Debian | Debian 12 release notes, ch. 5 | `rsyslog` no longer needed by default; journal logging |
| cronie project (via man7.org) | `crontab(5)`, `cron(8)` | `CRON_TZ`, `/var/log/cron`, cronie behavior |
| util-linux (via man7.org) | `flock(1)` | Lock-based overlap prevention |
| systemd (via man7.org) | `journalctl(1)` | Journal queries by unit |
| freedesktop.org | `systemd.timer`, `systemd.time` | `Persistent=`, `OnCalendar=` syntax |
| Microsoft Learn | Use systemd to manage Linux services with WSL | `systemd=true`, WSL 0.67.6+, instance not kept alive |
| Microsoft Learn | Advanced settings configuration in WSL | `[boot]` command |
| Apple | Control access to files and folders on Mac | Privacy & Security / Full Disk Access settings |
| Apple Developer Forums | Cron job and Full Disk Access thread | Community-reported FDA workaround and its limits |
