@echo off
setlocal
cd /d "%~dp0"
set "NODE_EXE="
for %%N in (node.exe) do set "NODE_EXE=%%~$PATH:N"
if not defined NODE_EXE if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" set "NODE_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not defined NODE_EXE goto sem_node
if not exist "node_modules\vite\bin\vite.js" goto sem_dependencias
echo Abrindo o FinanCerto no navegador...
"%NODE_EXE%" "node_modules\vite\bin\vite.js" --open
if errorlevel 1 pause
exit /b
:sem_node
echo O Node.js nao foi encontrado. Instale a versao LTS do Node.js em https://nodejs.org/ e tente novamente.
pause
exit /b 1
:sem_dependencias
echo As ferramentas do projeto ainda nao estao instaladas. Abra o terminal na pasta e execute npm install.
pause
exit /b 1
