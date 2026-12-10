from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional

router = APIRouter()

SCHEMES_DATABASE = [
    {
        "id": "afc-loans",
        "name": "Agricultural Finance Corporation (AFC) Loans",
        "description": "Provides affordable credit facilities to farmers for land development, farm machinery, and agricultural production.",
        "category": "Credit",
        "benefits": [
            "Flexible repayment schedules aligned with harvest cycles.",
            "Financing for purchase of tractors, irrigation equipment, and seeds.",
            "Competitive interest rates compared to commercial banks."
        ],
        "official_url": "https://www.afc.co.ke/",
        "criteria": {
            "min_farm_size": 0.1,
            "max_farm_size": None,
            "crops": ["all"],
            "states": ["all"] # Using 'states' to map to Kenyan Counties
        }
    },
    {
        "id": "kilimo-bora",
        "name": "Kilimo Bora Program",
        "description": "An initiative aimed at increasing agricultural productivity and income for smallholder farmers through access to quality inputs and markets.",
        "category": "Income Support",
        "benefits": [
            "Access to subsidized fertilizer and certified seeds.",
            "Training on modern farming techniques and climate-smart agriculture.",
            "Linkages to reliable markets and off-takers."
        ],
        "official_url": "https://www.kilimo.go.ke/",
        "criteria": {
            "min_farm_size": 0.0,
            "max_farm_size": None,
            "crops": ["Maize", "Beans", "Rice", "Potatoes"],
            "states": ["all"]
        }
    },
    {
        "id": "klip",
        "name": "Kenya Livestock and Crop Insurance (KLIP)",
        "description": "A public-private partnership providing index-based insurance to protect farmers against drought and excessive rainfall.",
        "category": "Insurance",
        "benefits": [
            "Payouts triggered automatically by satellite weather data (no need for farm visits).",
            "Protects against catastrophic losses due to climate change.",
            "Subsidized premiums for smallholder farmers."
        ],
        "official_url": "https://kilimo.go.ke/kilimo-bora/",
        "criteria": {
            "min_farm_size": 0.0,
            "max_farm_size": None,
            "crops": ["Maize", "Livestock", "Wheat", "Beans"],
            "states": ["all"]
        }
    },
    {
        "id": "kalro-soil",
        "name": "KALRO Soil Testing Services",
        "description": "Kenya Agricultural and Livestock Research Organization provides scientific soil testing and fertilizer recommendations.",
        "category": "Soil",
        "benefits": [
            "Accurate analysis of soil pH, organic carbon, and essential nutrients.",
            "Customized fertilizer advice to prevent soil degradation.",
            "Increases yield while reducing unnecessary fertilizer costs."
        ],
        "official_url": "https://www.kalro.org/",
        "criteria": {
            "min_farm_size": 0.0,
            "max_farm_size": None,
            "crops": ["all"],
            "states": ["all"]
        }
    },
    {
        "id": "m-farm",
        "name": "M-Farm (Digital Marketplace)",
        "description": "A Kenyan agritech platform that connects farmers directly with buyers, providing real-time market prices.",
        "category": "Marketplace",
        "benefits": [
            "Eliminates middlemen by connecting farmers directly to bulk buyers.",
            "SMS and USSD based system (works on feature phones without internet).",
            "Provides daily price updates for major crops across different regions."
        ],
        "official_url": "https://mfarm.co.ke/",
        "criteria": {
            "min_farm_size": 0.0,
            "max_farm_size": None,
            "crops": ["all"],
            "states": ["all"]
        }
    },
    {
        "id": "fertilizer-subsidy",
        "name": "Kenya Fertilizer Subsidy Program",
        "description": "Government initiative to provide subsidized fertilizer to farmers to lower the cost of food production.",
        "category": "Subsidies",
        "benefits": [
            "Access to cheaper DAP and CAN fertilizers via the e-voucher system.",
            "Increased national food security and reduced cost of living.",
            "Available through National Cereals and Produce Board (NCPB) depots."
        ],
        "official_url": "https://www.kilimo.go.ke/",
        "criteria": {
            "min_farm_size": 0.0,
            "max_farm_size": None,
            "crops": ["all"],
            "states": ["all"]
        }
    },
    {
        "id": "nia-irrigation",
        "name": "National Irrigation Authority (NIA) Programs",
        "description": "Focuses on developing irrigation infrastructure and extending micro-irrigation systems to farmers.",
        "category": "Irrigation",
        "benefits": [
            "Access to reliable water supply for year-round farming.",
            "Support for installing drip and sprinkler irrigation systems.",
            "Reduces reliance on rain-fed agriculture, mitigating drought risks."
        ],
        "official_url": "https://www.irrigation.go.ke/",
        "criteria": {
            "min_farm_size": 0.1,
            "max_farm_size": None,
            "crops": ["all"],
            "states": ["all"]
        }
    }
]

@router.get("")
def get_schemes(category: Optional[str] = None):
    """
    Get a list of all Kenyan agricultural schemes, optionally filtered by category.
    """
    if category and category.lower() != "all":
        filtered = [s for s in SCHEMES_DATABASE if s["category"].lower() == category.lower()]
        return filtered
    return SCHEMES_DATABASE

@router.get("/{scheme_id}")
def get_scheme(scheme_id: str):
    """
    Get details of a specific scheme by ID.
    """
    scheme = next((s for s in SCHEMES_DATABASE if s["id"] == scheme_id), None)
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found")
    return scheme