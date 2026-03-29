# VAANI - Meeting Transcription App

This app is built with **Tauri** (Rust) and **React** (Vite).

## Frontend
- Current UI lives in `frontendv2/` (Vite root is set in `vite.config.ts`).

## Prerequisites
- **Node.js**: Install from [nodejs.org](https://nodejs.org/).
- **Rust & System Dependencies**: Follow the [Tauri Prerequisites Guide](https://tauri.app/v1/guides/getting-started/prerequisites) for Windows.
  - Be sure to install "C++ build tools" via the Visual Studio Installer.

## Installation
1. Open a terminal in this directory.
2. Install frontend dependencies:
   ```bash
   npm install
   ```

## Development
To run the app in development mode (with hot reload):
```bash
npm run tauri dev
```
This will launch the application window.

## Build
To build for production:
```bash
npm run tauri build
```
The output executable will be in `src-tauri/target/release`.
