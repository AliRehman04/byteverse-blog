`error: externally-managed-environment`

If `python3 -m pip install requests` stops with this error, pip is protecting the Python installation you selected. It is not telling you that `requests` is broken. For a library your code imports, create a virtual environment in your project and install the library there. For a standalone command like Black, use `pipx`. If the package is specifically for the operating system's Python, look for it in the system package manager.

**Quick fix for Bash or Zsh:** Open your project folder, then run:

```bash
python3 -m venv .venv
./.venv/bin/python -m pip install requests
```

This uses the new environment directly, so activation is optional. If the first command fails on Ubuntu or Debian, see the distro instructions below before running the second one. Replace `requests` with the library you need, or use your project's dependency file. Don't add `sudo` to the pip command.

**On this page:** [Why pip blocks the install](#why-pip-blocks-the-install) · [Create a working virtual environment](#create-a-working-virtual-environment) · [Ubuntu and Debian](#ubuntu-and-debian) · [macOS and other Linux distributions](#macos-and-other-linux-distributions) · [Choose pipx or the package manager](#choose-pipx-or-the-package-manager) · [Docker and CI](#docker-and-ci) · [Troubleshooting](#troubleshooting) · [FAQs](#frequently-asked-questions)

## Why pip blocks the install

On affected installations, the output starts like this. The advice below it varies depending on who packaged Python:

```text
error: externally-managed-environment

× This environment is externally managed
```

[PEP 668](https://peps.python.org/pep-0668/) introduced the convention. The current [PyPA specification](https://packaging.python.org/en/latest/specifications/externally-managed-environments/) says that an installer checks whether it is outside a virtual environment and whether the interpreter's standard-library directory contains an `EXTERNALLY-MANAGED` marker. When both conditions apply, pip normally refuses to install into that interpreter's default environment. The marker applies to the interpreter, not to a particular PyPI package.

Think of APT and pip as keeping separate records. APT tracks libraries that your distribution ships and updates alongside other system packages. Pip resolves the requirements of the Python package you asked it to install. If you put another version where the same Python can see it, Python might import that version first, even if the original distribution files were never overwritten. A script that worked yesterday can then start failing with an import error or a changed API.

That is also why `pip install --user` may not help. It changes the destination to your user directory, but that directory can still appear on the base interpreter's import path. Pip's check is not a write-permission error. Running it as root is not a fix.

If you have several Pythons installed, run the following with **the same** `python3` that reported the error. It prints the executable, whether it is a venv, and where pip's marker check looks. The marker can still exist underneath a venv's base interpreter; the venv status is what makes the difference.

```bash
python3 -c "import sys, sysconfig; from pathlib import Path; p = Path(sysconfig.get_path('stdlib')) / 'EXTERNALLY-MANAGED'; print(sys.executable); print('venv:', sys.prefix != sys.base_prefix); print(p, p.is_file())"
```

## Create a working virtual environment

Suppose your Flask project needs `requests` to call another service. That package must be installed into the Python that runs Flask. A project-local `.venv` gives that interpreter its own package directory; your other projects and the system Python keep theirs.

### Linux or macOS: Bash or Zsh

Use your existing project directory. If you're just trying the fix, create a clean `pip-demo` folder with `mkdir -p pip-demo` and enter it with `cd pip-demo`.

```bash
python3 --version
python3 -m pip --version
python3 -m venv .venv
source .venv/bin/activate
python -m pip --version
python -m pip install requests
python -c "import requests; print(requests.__file__)"
deactivate
```

The first pip check is diagnostic. If it says `No module named pip`, that does not by itself prevent the venv from getting its own pip. Try creating the venv and follow the distro-specific steps below if creation fails. Once inside the venv, the second pip check and the import should both point into `.venv`. `deactivate` restores your shell's previous `PATH`; it doesn't uninstall anything.

### Windows: PowerShell

Standard Windows Python installations don't normally report this error. These steps are for isolating project packages; if the error happened inside Ubuntu on WSL, follow the Linux instructions **inside WSL**, not these PowerShell commands.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip --version
python -m pip install requests
python -c "import requests; print(requests.__file__)"
deactivate
```

If `py` isn't available but `python` runs the installation you intend to use, create the environment with `python -m venv .venv`. If PowerShell blocks activation, use `.\.venv\Scripts\python.exe -m pip install requests` instead. There is no need to lower the execution policy. The [Python venv documentation](https://docs.python.org/3/library/venv.html#how-venvs-work) lists the activation scripts for other shells, including fish and Command Prompt.

### Use the same Python to install and run

Run `python -c "import sys; print(sys.executable); print(sys.prefix != sys.base_prefix)"`. For a project venv, the first line should identify `.venv` and the second should say `True`. A `(.venv)` prompt is a convenience, not proof. If you call the environment's Python directly, it works without that prompt.

For a project that already has `requirements.txt`, run `python -m pip install -r requirements.txt` from the project directory using the venv interpreter, then `python -m pip check`. That last command checks installed dependency metadata for conflicts; it doesn't test that the application works. Run your project's own tests or start it once as a separate check. Keep the dependency file in version control, not `.venv`; virtual environments are meant to be recreated, not copied to another machine.

## Ubuntu and Debian

### Ubuntu: Add venv support if it is missing

Ubuntu's packaged interpreter is managed by APT. On Ubuntu 24.04 LTS, for example, the [default `python3-venv` package](https://packages.ubuntu.com/noble/python3-venv) provides support for the distro's default Python. If `python3 -m venv .venv` reports that `ensurepip` is unavailable, check `command -v python3` and `python3 --version` first. If you are using Ubuntu's default Python, install the support package and retry:

```bash
sudo apt update
sudo apt install python3-venv
python3 -m venv .venv
./.venv/bin/python -m pip --version
```

`python3-full` is a broader installation, not a second mandatory step. Use it when you need the fuller distribution-provided Python environment described by [Ubuntu's developer documentation](https://ubuntu.com/developers/docs/howto/python-setup/). If you intentionally use a different minor version from your distro repositories, use the matching `python3.X-venv` package **if your repositories provide it**, where `X` is that minor version, and create the venv with that interpreter. If it came from a separate installer or version manager, use that provider's instructions instead of adding packages to Ubuntu's Python and hoping they affect the other interpreter. The [Linux and WSL setup guide](/blog/linux-wsl-setup-guide-2026-windows-developers) explains the larger Windows-to-Linux setup.

### Debian: Separate application packages from project libraries

The [Debian 12 release notes](https://www.debian.org/releases/bookworm/amd64/release-notes/ch-information.en.html#python3-pep-668) explain why Debian started marking its interpreter as externally managed. Debian's [`python3-venv` package](https://packages.debian.org/bookworm/python/python3-venv) follows the default interpreter for that release. If you need venv support for Debian's default Python, use `sudo apt update` and `sudo apt install python3-venv`. Create the venv in the project folder, then verify pip with `./.venv/bin/python -m pip --version`.

If you are maintaining a script intentionally run by `/usr/bin/python3`, and it needs the Debian-provided library, use the corresponding APT package instead. If you want an independent CLI on your personal `PATH`, use pipx. All three options can coexist: APT owns the distribution package, the project owns its `.venv`, and pipx owns its app environments.

## macOS and other Linux distributions

On macOS with Homebrew, start with `command -v python3` and `brew info python`. The first command shows which interpreter your shell resolves; the second describes the Homebrew formula. They answer different questions. A machine can have Homebrew Python alongside a python.org installation or another managed runtime. [Homebrew's Python guidance](https://docs.brew.sh/Language-Runtimes-and-Packages#python) recommends a venv for project packages in its externally managed Python. Use the Bash/Zsh workflow above. For a CLI, install pipx with Homebrew. To upgrade Homebrew's base Python or its bundled pip, use Homebrew rather than upgrading pip inside that base interpreter.

On Fedora and other Linux distributions, check the specific interpreter rather than assuming the behavior is identical across releases. A distribution may mark its Python while a separately installed interpreter on the same machine is not marked. If venv creation fails, check the distribution's packaging guidance. The [pipx installation guide](https://pipx.pypa.io/stable/how-to/install-pipx.html) lists `sudo dnf install pipx` for Fedora; Ubuntu's APT package names do not carry over to Fedora.

## Choose pipx or the package manager

### Use pipx when you want a command

If you want to type `black` from any directory, install the Black CLI in an isolated app environment. On Ubuntu or Debian where the package is available, run `sudo apt update` and `sudo apt install pipx`. With Homebrew, use `brew install pipx`. Then run `pipx ensurepath` and open a new terminal so it picks up the updated `PATH`.

```bash
pipx install black
pipx list
black --version
```

`pipx list` tells you whether pipx installed Black. `black --version` tells you whether your shell can run a Black executable. If there's a mismatch, `command -v black` shows which executable your shell found. Use `pipx upgrade black` to update the app and `pipx uninstall black` to remove it. If a team needs every developer and CI job to run exactly the same formatter version, pin it in the project's development dependencies instead of relying on each person's pipx install.

### Use APT when the distribution should own the package

For the distro Python on Debian or Ubuntu, check the package candidate first. The [Debian Requests package](https://packages.debian.org/bookworm/python3-requests) is called `python3-requests`; its PyPI package and Python import are both called `requests`.

```bash
apt-cache policy python3-requests
sudo apt install python3-requests
/usr/bin/python3 -c "import requests; print(requests.__file__)"
```

Run the install only if the listed candidate is what you need. Distro versions can differ from PyPI, and not every PyPI project has a distro package. Installing with APT does not populate a normal `.venv`; install the library inside the venv as well if that's where your application runs.

| Tool | Where it puts things | Project dependency? | Standalone command? |
|---|---|---|---|
| `pip` | Installs into the selected Python environment by default | Yes, when pointed at the project's venv | Can install one; in a project venv the command belongs to that project |
| `venv` | Creates an environment at the directory you choose | Yes, pair it with pip | Useful for project tools, not a cross-project app manager |
| `pipx` | One isolated environment per app, with commands exposed on `PATH` | No, it won't make the library importable by your project | Yes |
| APT | Distribution-managed paths | Mainly for code deliberately run against the distro Python | Yes, when the distro ships the app |

### What about `--break-system-packages`?

The [pip override](https://pip.pypa.io/en/stable/cli/pip_install/#cmdoption-break-system-packages) allows pip to modify an externally managed installation. It does not make pip and the distribution agree on compatible versions. Even where pip writes to a separate directory, a package can shadow a distro library at import time. Don't set it globally in pip configuration or use it as your everyday install option. Deleting the marker removes the warning for later operations without fixing the underlying ownership problem. Leave it in place.

## Docker and CI

The base image matters more than the fact that the build runs in Docker. If you install Python with APT on Debian or Ubuntu, it's still the distro Python. The [official Python image](https://hub.docker.com/_/python) supplies a separate Python installation; you can use it or keep the distro base and create a venv. PEP 668 recommends keeping the marker in distributions' container images too.

Here is a documentation-checked smoke-test Dockerfile for a Debian base. It uses a venv at `/opt/venv`, sets `PATH` so later commands use it, and checks that the import works at runtime:

```dockerfile
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-venv ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:${PATH}"
RUN python -m pip install --no-cache-dir requests
CMD ["python", "-c", "import requests; print(requests.__version__)"]
```

From the directory containing that Dockerfile, run `docker build -t pep668-demo .` and then `docker run --rm pep668-demo`. Expect a Requests version on standard output. This demonstration doesn't pin a version. In a production build, use your project's pinned dependency file, pin the base image to a known version or digest, and update both intentionally. In CI, call `.venv/bin/python` explicitly in each step that needs it; a shell activation in one step may not carry over to the next. If you're new to images and containers, start with the [Docker getting-started guide](/blog/docker-for-beginners-2026-guide).

## Troubleshooting

| Symptom | Likely cause and check | Fix and verification |
|---|---|---|
| `venv` cannot be imported, or creation reports missing `ensurepip` | Check `python3 --version`, `command -v python3`, and `python3 -m venv --help`. Help can work even when bootstrapping pip fails. | Add venv support for that interpreter. Retry creation and confirm `./.venv/bin/python -m pip --version`. |
| Activation says the script doesn't exist | The shell script may not match your shell, or you're in the wrong directory. In PowerShell, check `Test-Path .\.venv\Scripts\python.exe`. In Bash or Zsh, run `test -x .venv/bin/python; echo $?` (`0` means it exists and is executable). | Use the right script or the interpreter path directly; print `sys.executable` to confirm. |
| PowerShell blocks activation | `Get-ExecutionPolicy -List` shows policy scopes; the `.exe` can still work without running the activation script. | Use `.\.venv\Scripts\python.exe -m pip --version` and install using that same executable. |
| pip still reports PEP 668 | The invoked Python is still outside `.venv`. Check `python -m pip --version` and the `sys.prefix` test. | Call the venv's Python explicitly. Verify its path before retrying. |
| Installation succeeds but your code can't import it | Compare `python -m pip show requests` with `sys.executable` from the failing process. If both refer to the venv, check whether a local `requests.py` is shadowing the package. | Align the interpreters or rename the shadowing file. Verify with `python -c "import requests; print(requests.__file__)"`. |
| Terminal works but VS Code fails | The editor, debugger or notebook can use a different Python. Run the executable check in the failing context. | Use **Python: Select Interpreter** or the notebook's kernel picker, then rerun the check. See [VS Code's environment guide](https://code.visualstudio.com/docs/python/environments). |
| Venv has the wrong Python version | Run `./.venv/bin/python --version` (or the Windows equivalent). Activating cannot change the Python it was created with. | Create a fresh venv with the intended interpreter and reinstall dependencies. Verify the version and run the tests before discarding the old environment. |
| Installing from `requirements.txt` fails | Check that you're in the project directory and running the pip inside `.venv`. A missing file, resolver conflict, or unavailable wheel is not itself a PEP 668 error. | Fix the specific error printed by pip, rerun the install, then use `python -m pip check` and the project's tests. |

## Frequently asked questions

### What does externally-managed-environment mean in Python?

The Python you invoked is marked as managed by another package manager. Pip stops rather than changing the default environment. The message doesn't mean Python or pip needs reinstalling.

### How do I fix the PEP 668 error?

Choose the install target. Use a project venv for something you import, pipx for a standalone CLI, and the system package manager for something the OS should maintain.

### Why does pip install fail on Ubuntu?

If it prints this exact error, you likely invoked Ubuntu's managed interpreter outside a venv. Other pip failures, such as a missing wheel or a network timeout, have different causes. Diagnose the message you actually got.

### Does pip install --user fix the error?

Not on affected interpreters. A user install may still influence what the base Python imports, so it is normally blocked too.

### Should I use venv or pipx?

If you run `import requests`, use a venv. If you want to type `black` from any directory without activating a project, use pipx. If the project pins Black for the whole team, install that pinned development dependency in the project.

### Is --break-system-packages safe?

It is an explicit override, not a guarantee. You may introduce conflicting versions into a shared interpreter's import path. Prefer a venv even in a container unless you have a specific reason to change the base environment.

### How do I install Python packages without sudo?

Create a venv in a writable folder and use its pip. Only the initial distro package setup might need an administrator if venv support is missing.

### Does this error affect Windows?

Not typically with standard Windows Python. If your terminal is running Ubuntu under WSL, that is a Linux environment and can enforce the rule. Check the interpreter path, not just the operating system on your desktop.

### Can I use pip inside a virtual environment?

Yes. Use `python -m pip` after activation or invoke the venv's Python directly. Check the path returned by `python -m pip --version` before installing.

### How do I check whether my virtual environment is active?

Check `sys.executable` and whether `sys.prefix != sys.base_prefix`. An interpreter can belong to a venv even if you used its absolute path and never activated it.
