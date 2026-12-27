from app.services.municipalities_service import Municipality, get_municipality
from fastapi import APIRouter, HTTPException, Path

router = APIRouter(prefix="/municipalities", tags=["Municipalities"])


@router.get(
    "/{id}",
    summary="Municipal solar potential, similar authorities and annual connections",
    responses={404: {"description": "Unknown authority"}, 503: {"description": "Municipal data unavailable"}},
)
def municipality(id: int = Path(gt=0, description="Ministry authority ID, e.g. 5000")) -> Municipality:
    """Solar MW and percentages by primary category, ranked peers and annual additions.

    Potential is installed plus remaining MW. National utilization is weighted by potential.
    Blank rates are null; missing rankings or history are empty lists. National means use
    authorities represented in the connections export, including years with zero additions.
    The latest year may be partial; see coverage.last_connection_date.
    """
    try:
        result = get_municipality(id)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Municipal data unavailable") from exc
    if result is None:
        raise HTTPException(status_code=404, detail="Unknown municipality")
    return result
