from fastapi import APIRouter, HTTPException, status

from app.schemas.item import Item, ItemCreate

router = APIRouter(prefix="/items", tags=["items"])

# Almacenamiento en memoria de ejemplo; reemplazar por una base de datos real.
_items: dict[int, Item] = {}


@router.get("", response_model=list[Item])
def list_items() -> list[Item]:
    return list(_items.values())


@router.post("", response_model=Item, status_code=status.HTTP_201_CREATED)
def create_item(payload: ItemCreate) -> Item:
    item = Item(id=len(_items) + 1, **payload.model_dump())
    _items[item.id] = item
    return item


@router.get("/{item_id}", response_model=Item)
def get_item(item_id: int) -> Item:
    if item_id not in _items:
        raise HTTPException(status_code=404, detail="Item no encontrado")
    return _items[item_id]
