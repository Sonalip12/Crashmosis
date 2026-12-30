import docker

client = docker.from_env()


def backend_down():
    container = client.containers.get("minimart-backend")

    if container.status != "running":
        return {"message": "Backend is already stopped"}

    container.stop(timeout=10)

    return {
        "incident_id": "INC-001",
        "incident": "Backend Server Down",
        "status": "Triggered",
        "message": "MiniMart backend has been stopped"
    }


def recover_backend():
    container = client.containers.get("minimart-backend")

    if container.status == "running":
        return {"message": "Backend is already running"}

    container.start()

    return {
        "incident_id": "INC-001",
        "status": "Recovery started",
        "message": "MiniMart backend has been started"
    }