use serde::{Deserialize, Serialize};
use std::process::Stdio;
use tauri::{AppHandle, Emitter};
use tokio::io::AsyncBufReadExt;
use tokio::process::Command;

const COLIMA: &str = "/opt/homebrew/bin/colima";
const PATH_ENV: &str = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin";

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ColimaStatus {
    pub running: bool,
    pub name: String,
    pub arch: String,
    pub runtime: String,
    pub kubernetes: String,
    pub address: String,
    pub profile: String,
}

#[tauri::command]
pub async fn colima_status() -> Result<ColimaStatus, String> {
    let status_out = Command::new(COLIMA)
        .args(["status"])
        .env("PATH", PATH_ENV)
        .output()
        .await
        .map_err(|e| format!("colima not found: {}", e))?;

    // colima status exits 0 when running, non-zero when stopped.
    // Output goes to stderr (zerolog), not stdout — don't check text content.
    let running = status_out.status.success();

    let list_out = Command::new(COLIMA)
        .args(["list", "--json"])
        .env("PATH", PATH_ENV)
        .output()
        .await
        .ok();

    let mut address = String::new();
    let mut arch = "aarch64".to_string();
    let mut runtime = "docker".to_string();

    if let Some(lo) = list_out {
        let s = String::from_utf8_lossy(&lo.stdout);
        if let Ok(json) = serde_json::from_str::<serde_json::Value>(&s) {
            if let Some(first) = json.as_array().and_then(|a| a.first()) {
                address = first["address"].as_str().unwrap_or("").to_string();
                arch = first["arch"].as_str().unwrap_or("aarch64").to_string();
                runtime = first["runtime"].as_str().unwrap_or("docker").to_string();
            }
        }
    }

    Ok(ColimaStatus {
        running,
        name: "default".to_string(),
        arch,
        runtime,
        kubernetes: "disabled".to_string(),
        address,
        profile: "default".to_string(),
    })
}

#[tauri::command]
pub async fn colima_start(app: AppHandle, cpu: u32, memory: u32, disk: u32) -> Result<String, String> {
    let mut child = Command::new(COLIMA)
        .args([
            "start",
            "--cpu", &cpu.to_string(),
            "--memory", &memory.to_string(),
            "--disk", &disk.to_string(),
        ])
        .env("PATH", PATH_ENV)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start colima: {}", e))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let app1 = app.clone();
    if let Some(out) = stdout {
        tokio::spawn(async move {
            let mut reader = tokio::io::BufReader::new(out).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                let _ = app1.emit("colima-output", line);
            }
        });
    }

    let app2 = app.clone();
    if let Some(err) = stderr {
        tokio::spawn(async move {
            let mut reader = tokio::io::BufReader::new(err).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                let _ = app2.emit("colima-output", line);
            }
        });
    }

    let status = child.wait().await.map_err(|e| format!("Wait error: {}", e))?;

    if status.success() {
        Ok("Colima started successfully".to_string())
    } else {
        Err("Colima failed to start. Check log output above.".to_string())
    }
}

#[tauri::command]
pub async fn colima_stop(app: AppHandle) -> Result<String, String> {
    let mut child = Command::new(COLIMA)
        .args(["stop"])
        .env("PATH", PATH_ENV)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to stop colima: {}", e))?;

    let app1 = app.clone();
    if let Some(out) = child.stdout.take() {
        tokio::spawn(async move {
            let mut reader = tokio::io::BufReader::new(out).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                let _ = app1.emit("colima-output", line);
            }
        });
    }

    let status = child.wait().await.map_err(|e| format!("Wait error: {}", e))?;

    if status.success() {
        Ok("Colima stopped".to_string())
    } else {
        Err("Failed to stop Colima".to_string())
    }
}

#[tauri::command]
pub async fn colima_restart(app: AppHandle, cpu: u32, memory: u32, disk: u32) -> Result<String, String> {
    colima_stop(app.clone()).await?;
    colima_start(app, cpu, memory, disk).await
}
