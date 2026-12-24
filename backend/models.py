"""Every editable piece of the website is described here.

To add a collection: add a model, register it in COLLECTIONS, add its table in
sql/, and add its form in frontend/src/admin/schemas.js.
"""
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import (
    AfterValidator, BaseModel, ConfigDict, EmailStr, Field, PlainSerializer, model_validator,
)


def _safe_url(v: str) -> str:
    """Only web addresses, site paths, mail and phone links. Blocks javascript: URLs."""
    if v and not (
        v.startswith(("https://", "http://", "mailto:", "tel:"))
        or (v.startswith("/") and not v.startswith("//"))
    ):
        raise ValueError("must start with https:// or /")
    return v


Money = Annotated[
    Decimal,
    Field(ge=0, le=999999, max_digits=8, decimal_places=2),
    PlainSerializer(float, return_type=float),
]
Slug = Annotated[str, Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=80)]
Url = Annotated[str, Field(max_length=500), AfterValidator(_safe_url)]
Short = Annotated[str, Field(min_length=1, max_length=160)]
OptShort = Annotated[str, Field(max_length=160)]
Long = Annotated[str, Field(max_length=5000)]
Lines = Annotated[list[Short], Field(max_length=40)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Item(Strict):
    published: bool = True
    position: int = Field(0, ge=0)


class Priced(Item):
    price: Money
    compare_at_price: Money | None = None
    price_unit: OptShort = ""

    @model_validator(mode="after")
    def _compare(self):
        if self.compare_at_price is not None and (
            self.price is None or self.compare_at_price <= self.price
        ):
            raise ValueError("The crossed-out price must be higher than the price")
        return self


class Service(Priced):
    slug: Slug
    title: Short
    summary: Long = ""
    description: Long = ""
    icon: OptShort = "briefcase"
    image_url: Url = ""
    highlights: Lines = []
    price: Money | None = None  # optional: no price shown when empty


class Plan(Priced):
    slug: Slug
    name: Short
    months: int | None = Field(None, ge=1, le=36)
    assistants: int | None = Field(None, ge=1, le=50)
    features: Lines = []
    featured: bool = False


class Product(Priced):
    slug: Slug
    name: Short
    description: Long = ""
    image_url: Url = ""


class Faq(Item):
    question: Annotated[str, Field(min_length=1, max_length=300)]
    answer: Long


class Value(Item):
    title: Short
    body: Long = ""
    image_url: Url = ""


class TeamMember(Item):
    name: Short
    role: OptShort = ""
    bio: Long = ""
    photo_url: Url = ""
    linkedin_url: Url = ""


class Step(Item):
    title: Short
    body: Long = ""


class InterviewQuestion(Item):
    question: Annotated[str, Field(min_length=1, max_length=300)]
    tip: Long


COLLECTIONS: dict[str, type[Item]] = {
    "services": Service,
    "plans": Plan,
    "products": Product,
    "faqs": Faq,
    "company_values": Value,
    "team_members": TeamMember,
    "steps": Step,
    "interview_questions": InterviewQuestion,
}


# ---- One-off settings, stored as key -> JSON in site_settings ----

class SiteSettings(Strict):
    name: Short
    tagline: OptShort = ""
    logo_url: Url = ""
    currency: Annotated[str, Field(pattern=r"^[A-Z]{3}$")] = "USD"
    announcement: OptShort = ""
    announcement_link: Url = ""


class HeroSettings(Strict):
    title: Short
    subtitle: Long = ""
    cta_label: Short
    image_url: Url = ""
    image_alt: OptShort = ""


class AboutSettings(Strict):
    eyebrow: OptShort = ""
    title: Short
    body: Long = ""
    image_url: Url = ""
    image_alt: OptShort = ""


class HeadingSettings(Strict):
    services_title: Short
    services_intro: Long = ""
    pricing_title: Short
    pricing_intro: Long = ""
    products_title: Short
    products_intro: Long = ""
    values_title: Short
    values_intro: Long = ""
    faq_title: Short
    # Added later, so these need defaults: settings saved before them must still load.
    resume_title: Short = "See the difference a resume makes"
    resume_intro: Long = ""
    steps_title: Short = "How it works"
    steps_intro: Long = ""
    practice_title: Short = "Practice an interview question"
    practice_intro: Long = ""
    band_title: Short = "Your career, our responsibility"
    band_image_url: Url = ""
    team_title: Short
    contact_title: Short
    contact_intro: Long = ""


class Location(Strict):
    label: OptShort = ""
    address: Short


class ContactSettings(Strict):
    phones: Lines = []
    email: EmailStr
    hours: Lines = []
    locations: list[Location] = Field([], max_length=10)
    success_message: Short


class SeoSettings(Strict):
    title: Short
    description: Annotated[str, Field(max_length=320)] = ""


SETTINGS: dict[str, type[Strict]] = {
    "site": SiteSettings,
    "hero": HeroSettings,
    "about": AboutSettings,
    "headings": HeadingSettings,
    "contact": ContactSettings,
    "seo": SeoSettings,
}


# ---- Requests ----

class EnquiryIn(Strict):
    name: Annotated[str, Field(min_length=1, max_length=120)]
    email: EmailStr
    phone: Annotated[str, Field(pattern=r"^\+?[0-9 ()\-.]{7,24}$")]
    interest: OptShort = ""
    message: Annotated[str, Field(min_length=1, max_length=4000)]
    website: Annotated[str, Field(max_length=200)] = ""  # honeypot: people never see it


EnquiryStatus = Literal["New", "Contacted", "Closed"]


class EnquiryUpdate(Strict):
    status: EnquiryStatus
    notes: Long = ""


class PriceChange(Strict):
    collection: Literal["services", "plans", "products"]
    id: str
    price: Money | None
    compare_at_price: Money | None = None


class PriceChanges(Strict):
    changes: list[PriceChange] = Field(min_length=1, max_length=200)


class Reorder(Strict):
    ids: list[str] = Field(min_length=1, max_length=200)


Role = Literal["admin", "editor"]
Password = Annotated[str, Field(min_length=10, max_length=72)]


class UserIn(Strict):
    email: EmailStr
    password: Password
    role: Role = "editor"


class PasswordIn(Strict):
    password: Password


class LoginIn(Strict):
    email: EmailStr
    password: str
