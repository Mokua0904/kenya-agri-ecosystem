from pydantic import BaseModel
from typing import Optional

class AddressBase(BaseModel):
    address_type: Optional[str] = None # 'Farm', 'Warehouse', 'Home', 'Business'
    street_address: Optional[str] = None
    town_city: Optional[str] = None   # Updated for Kenya/International
    county: Optional[str] = None      # Updated for Kenya (replaces 'state')
    postal_code: Optional[str] = None # Updated for Kenya/International
    is_default: bool = False

class AddressCreate(AddressBase):
    user_id: int

class Address(AddressBase):
    address_id: int
    user_id: int

    class Config:
        from_attributes = True