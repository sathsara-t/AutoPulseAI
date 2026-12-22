"""Service package catalog."""

from fastapi import APIRouter, Depends

from app.database import Store, get_db
from app.models import ServicePackage
from app.schemas import PackageOut

router = APIRouter(prefix="/api/packages", tags=["packages"])


@router.get("", response_model=list[PackageOut])
def list_packages(db: Store = Depends(get_db)) -> list[ServicePackage]:
    return db.find(ServicePackage, sort=[("id", 1)])
