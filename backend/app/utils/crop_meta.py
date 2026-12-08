"""Human-readable crop metadata for API responses.

This is presentation metadata only. The trained model's class list remains the
source of truth for what can be predicted.
"""

from __future__ import annotations

CROP_META: dict[str, dict[str, str]] = {
    "apple": {"name": "Apple", "local_name": "Seb · सेब", "icon": "🍎"},
    "banana": {"name": "Banana", "local_name": "Kela · केला", "icon": "🍌"},
    "blackgram": {"name": "Black gram", "local_name": "Urad · उड़द", "icon": "🫘"},
    "chickpea": {"name": "Chickpea", "local_name": "Chana · चना", "icon": "🫛"},
    "coconut": {"name": "Coconut", "local_name": "Nariyal · नारियल", "icon": "🥥"},
    "coffee": {"name": "Coffee", "local_name": "Coffee · कॉफ़ी", "icon": "☕"},
    "cotton": {"name": "Cotton", "local_name": "Kapas · कपास", "icon": "🌿"},
    "grapes": {"name": "Grapes", "local_name": "Angoor · अंगूर", "icon": "🍇"},
    "jute": {"name": "Jute", "local_name": "Jute · जूट", "icon": "🌾"},
    "kidneybeans": {"name": "Kidney beans", "local_name": "Rajma · राजमा", "icon": "🫘"},
    "lentil": {"name": "Lentil", "local_name": "Masoor · मसूर", "icon": "🫛"},
    "maize": {"name": "Maize", "local_name": "Makka · मक्का", "icon": "🌽"},
    "mango": {"name": "Mango", "local_name": "Aam · आम", "icon": "🥭"},
    "mothbeans": {"name": "Moth bean", "local_name": "Moth · मोठ", "icon": "🫘"},
    "mungbean": {"name": "Mung bean", "local_name": "Moong · मूंग", "icon": "🫛"},
    "muskmelon": {"name": "Muskmelon", "local_name": "Kharbooja · खरबूजा", "icon": "🍈"},
    "orange": {"name": "Orange", "local_name": "Santra · संतरा", "icon": "🍊"},
    "papaya": {"name": "Papaya", "local_name": "Papita · पपीता", "icon": "🍐"},
    "pigeonpeas": {"name": "Pigeon pea", "local_name": "Arhar / Tur · अरहर", "icon": "🫛"},
    "pomegranate": {"name": "Pomegranate", "local_name": "Anar · अनार", "icon": "🍎"},
    "rice": {"name": "Rice", "local_name": "Paddy · धान", "icon": "🌾"},
    "watermelon": {"name": "Watermelon", "local_name": "Tarbooz · तरबूज़", "icon": "🍉"},
}


def crop_meta(label: str) -> dict[str, str]:
    return CROP_META.get(
        label,
        {
            "name": label.replace("_", " ").title(),
            "local_name": label.replace("_", " ").title(),
            "icon": "🌱",
        },
    )
