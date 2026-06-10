use serde::{Deserialize, Serialize};
use std::process::Command;

const DOCKER: &str = "/opt/homebrew/bin/docker";
const PATH_ENV: &str = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin";

fn ensure_docker_config() -> String {
    let home = std::env::var("HOME").unwrap_or_default();
    let dir = format!("{}/.colima-gui/docker", home);
    let file = format!("{}/config.json", dir);
    if !std::path::Path::new(&file).exists() {
        let _ = std::fs::create_dir_all(&dir);
        // Minimal config — no credsStore so docker-credential-desktop is never called
        let _ = std::fs::write(&file, r#"{"auths":{},"currentContext":"colima"}"#);
    }
    dir
}

fn docker_cmd() -> Command {
    let home = std::env::var("HOME").unwrap_or_default();
    let mut cmd = Command::new(DOCKER);
    cmd.env("PATH", PATH_ENV);
    cmd.env("DOCKER_HOST", format!("unix://{}/.colima/default/docker.sock", home));
    cmd.env("DOCKER_CONFIG", ensure_docker_config());
    cmd
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Container {
    pub id: String,
    pub name: String,
    pub image: String,
    pub status: String,
    pub state: String,
    pub ports: String,
    pub created: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DockerImage {
    pub id: String,
    pub repository: String,
    pub tag: String,
    pub size: String,
    pub created: String,
}

#[tauri::command]
pub async fn docker_list_containers() -> Result<Vec<Container>, String> {
    let out = docker_cmd()
        .args(["ps", "-a", "--format", "{{json .}}"])
        .output()
        .map_err(|e| format!("docker error: {}", e))?;

    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).to_string());
    }

    let mut containers = Vec::new();
    for line in String::from_utf8_lossy(&out.stdout).lines() {
        if line.is_empty() { continue; }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            containers.push(Container {
                id: v["ID"].as_str().unwrap_or("").to_string(),
                name: v["Names"].as_str().unwrap_or("").to_string(),
                image: v["Image"].as_str().unwrap_or("").to_string(),
                status: v["Status"].as_str().unwrap_or("").to_string(),
                state: v["State"].as_str().unwrap_or("").to_string(),
                ports: v["Ports"].as_str().unwrap_or("").to_string(),
                created: v["CreatedAt"].as_str().unwrap_or("").to_string(),
            });
        }
    }
    Ok(containers)
}

#[tauri::command]
pub async fn docker_start_container(id: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["start", &id])
        .output()
        .map_err(|e| e.to_string())?;

    if out.status.success() {
        Ok(format!("Container {} started", id))
    } else {
        Err(String::from_utf8_lossy(&out.stderr).to_string())
    }
}

#[tauri::command]
pub async fn docker_stop_container(id: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["stop", &id])
        .output()
        .map_err(|e| e.to_string())?;

    if out.status.success() {
        Ok(format!("Container {} stopped", id))
    } else {
        Err(String::from_utf8_lossy(&out.stderr).to_string())
    }
}

#[tauri::command]
pub async fn docker_remove_container(id: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["rm", "-f", &id])
        .output()
        .map_err(|e| e.to_string())?;

    if out.status.success() {
        Ok(format!("Container {} removed", id))
    } else {
        Err(String::from_utf8_lossy(&out.stderr).to_string())
    }
}

#[tauri::command]
pub async fn docker_list_images() -> Result<Vec<DockerImage>, String> {
    let out = docker_cmd()
        .args(["images", "--format", "{{json .}}"])
        .output()
        .map_err(|e| format!("docker error: {}", e))?;

    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).to_string());
    }

    let mut images = Vec::new();
    for line in String::from_utf8_lossy(&out.stdout).lines() {
        if line.is_empty() { continue; }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            images.push(DockerImage {
                id: v["ID"].as_str().unwrap_or("").to_string(),
                repository: v["Repository"].as_str().unwrap_or("").to_string(),
                tag: v["Tag"].as_str().unwrap_or("").to_string(),
                size: v["Size"].as_str().unwrap_or("").to_string(),
                created: v["CreatedAt"].as_str().unwrap_or("").to_string(),
            });
        }
    }
    Ok(images)
}

#[tauri::command]
pub async fn docker_remove_image(id: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["rmi", &id])
        .output()
        .map_err(|e| e.to_string())?;

    if out.status.success() {
        Ok(format!("Image {} removed", id))
    } else {
        Err(String::from_utf8_lossy(&out.stderr).to_string())
    }
}

#[tauri::command]
pub async fn docker_get_logs(id: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["logs", "--tail", "200", &id])
        .output()
        .map_err(|e| e.to_string())?;

    // docker logs writes to stderr by design
    let stdout = String::from_utf8_lossy(&out.stdout).to_string();
    let stderr = String::from_utf8_lossy(&out.stderr).to_string();
    Ok(format!("{}{}", stdout, stderr))
}

#[tauri::command]
pub async fn docker_pull_image(image: String) -> Result<String, String> {
    let out = docker_cmd()
        .args(["pull", &image])
        .output()
        .map_err(|e| e.to_string())?;

    if out.status.success() {
        Ok(format!("Image {} pulled successfully", image))
    } else {
        Err(String::from_utf8_lossy(&out.stderr).to_string())
    }
}
