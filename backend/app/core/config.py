from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mysql_host: str = "mysql"
    mysql_port: int = 3306
    mysql_user: str = "appuser"
    mysql_password: str = "changeme"
    mysql_database: str = "appdb"

    minio_endpoint: str = "minio:9000"
    minio_root_user: str = "minioadmin"
    minio_root_password: str = "minioadmin"
    minio_bucket: str = "app-bucket"

    class Config:
        env_file = ".env"


settings = Settings()
