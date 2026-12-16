"""Single source of truth for property facts used in structured data, llms.txt and the agent page.
Run `python3 tools/build_seo.py` after editing to regenerate JSON-LD blocks and llms.txt."""

SITE = "https://redarrowcabins.com"
API = "https://api.redarrowcabins.com"  # Book N' Gather booking worker. See README "Go live".
PHONE = "+1-269-218-8914"
PHONE_DISPLAY = "269-218-8914"
UPDATED = "2026-12-16"

PROPERTY = {
    "name": "Red Arrow Cabins",
    "summary": "A boutique retreat of five log cabins in Harbor Country, Michigan, 5 minutes from Warren Dunes State Park and less than a mile from local wineries.",
    "manager": "Book N' Gather",
    "manager_url": "https://bookngather.com/",
    "region": "Harbor Country, Southwest Michigan, USA",
    "street": "6264 Elm Dr",
    "locality": "Sawyer",
    "postal": "49125",
    "season": "Open April 1 through November 30. Closed in winter.",
    "checkin": "16:00", "checkout": "11:00",
    "deposit": "$150 refundable security deposit per cabin; signed rental agreement required.",
    "cancellation": "50% refund if cancelled at least 15 days before arrival; no refund within 15 days of arrival. Changes need at least 1 week's notice; reservations of more than one cabin need 30 days' notice.",
    "rules": "Primary renter must be 25 or older. No parties or events. All cabins are non-smoking ($150 fee for smoking inside).",
    "pets": "Well-behaved dogs are welcome in every cabin (up to 2 per booking). Pet fees, if any, are shown in the price quote.",
    "min_nights": 2,
    "shared": ["Hot tub", "Cedar barrel sauna", "Shared grassy clearing with lawn games", "Professional pest and mosquito control"],
    "every_cabin": ["Covered porch", "Private fire pit", "Picnic table", "Charcoal grill", "Air conditioning", "Heat", "TV", "Free high-speed Wi-Fi", "Kitchenette with microwave, mini or full-size fridge, coffee maker and toaster", "Bathroom with shower", "Linens and towels", "Ceiling fans", "Dogs allowed"],
    "distances": [
        ("Warren Dunes State Park (Lake Michigan beach and dunes)", "5 minute drive (about 2 miles)"),
        ("Local wineries (Lake Michigan Shore Wine Trail)", "less than 1 mile"),
        ("Lake Michigan beaches", "about 10 minutes"),
        ("Downtown Three Oaks", "11 minutes"),
        ("Downtown New Buffalo", "15 minutes"),
        ("Chicago", "about 90 minutes"),
    ],
    "nearby_beaches": ["Warren Dunes State Park", "Weko Beach (Bridgman)", "Grand Mere State Park (Stevensville)", "Union Pier Beach", "Silver Beach (St. Joseph)"],
    "good_for": ["Couples", "Families", "Groups of friends", "Family reunions", "Small company retreats", "Travelers with dogs"],
}

CABINS = [
    dict(key="acorn", name="The Acorn", sleeps=5, bedrooms=2, beds="1 king, 1 full, 1 twin",
         layout="Two open loft sleeping areas (no doors) joined by a catwalk. Largest living room on the property, wood-burning stove, dining table, full-size refrigerator.",
         best_for="Families or a close group of up to 5", accessible=False, img="acorn-living"),
    dict(key="pine", name="The Pine", sleeps=5, bedrooms=2, beds="1 queen (private bedroom), 3 twins (open loft)",
         layout="Private queen bedroom on the main floor plus an open loft with three twin beds. Wheelchair accessible.",
         best_for="Families, guests who need accessibility", accessible=True, img="pine-exterior"),
    dict(key="firefly", name="The Firefly", sleeps=5, bedrooms=2, beds="1 queen (private bedroom), 3 twins (open loft)",
         layout="Private queen bedroom plus an open loft with three twin beds.",
         best_for="Families or friends wanting one private bedroom", accessible=False, img="firefly-exterior"),
    dict(key="driftwood", name="The Driftwood", sleeps=2, bedrooms=1, beds="1 queen (private bedroom)",
         layout="Private queen bedroom, living area with couch, kitchenette.",
         best_for="Couples", accessible=False, img="driftwood-exterior"),
    dict(key="hideout", name="The Hideout", sleeps=2, bedrooms=1, beds="1 queen (private bedroom)",
         layout="Private queen bedroom, living room, table for four, kitchenette, covered wraparound porch.",
         best_for="Couples", accessible=False, img="hideout-exterior"),
]

FAQ = [
    ("Where is Red Arrow Cabins?", "6264 Elm Dr, Sawyer, MI 49125, in Harbor Country, Southwest Michigan: about 5 minutes from Warren Dunes State Park and 90 minutes from Chicago."),
    ("Why book directly instead of on Airbnb or Vrbo?", "It's the same cabins and hosts, without the guest service fee that booking sites add at checkout. You also deal directly with the management team, and you can book all five cabins in one checkout."),
    ("When is Red Arrow Cabins open?", PROPERTY["season"]),
    ("What are check-in and checkout times?", "Check-in is after 4:00 PM and checkout is by 11:00 AM. Early check-in may be possible if the cabin is ready."),
    ("What is the cancellation policy?", PROPERTY["cancellation"]),
    ("Are dogs allowed?", PROPERTY["pets"]),
    ("Is there a security deposit?", PROPERTY["deposit"]),
    ("What are the house rules?", PROPERTY["rules"]),
    ("Do the cabins have TVs and Wi-Fi?", "Yes. Every cabin has a TV and free high-speed Wi-Fi."),
    ("Can a group book all five cabins?", "Yes. All five cabins together sleep up to 19 guests around a shared clearing with the hot tub and sauna. Book the whole property online in one booking with one checkout: choose \"All 5 cabins\" on the booking page. Questions? Call or text " + PHONE_DISPLAY + "."),
    ("Do the lofts have doors?", "No. The Acorn's two lofts and the twin-bed lofts in the Pine and Firefly are open. The Pine and Firefly also have a private queen bedroom; the Driftwood and Hideout have a private queen bedroom only."),
    ("Are there a lot of mosquitoes or bugs?", "The property has professional pest and mosquito control, so evenings outside by the fire are comfortable. The cabins are in the woods, so guests may still see the odd bug, tick or bee."),
    ("How do I contact Red Arrow Cabins?", "Call or text " + PHONE_DISPLAY + ". Texting is the quickest way to ask a question before or during your stay."),
    ("Who manages Red Arrow Cabins?", "Red Arrow Cabins is professionally managed by Book N' Gather, a vacation rental management company in Southwest Michigan."),
]

# Real Google reviews, as supplied by the owner (Dec 2026). Shown as first name + last initial.
# "pull" is a short phrase taken from the review itself, for headline use. Text is verbatim except: review 2 is
# trimmed (… marks cuts, emoji dropped); review 4 "if the area" typo fixed to "of the area".
REVIEWS = [
    dict(name="Thomas M.", trip="Family vacation", source="Google", rating=5,
         pull="We've been coming for 7 years",
         text="We've been coming to the Red Arrow cabins off and on for 7 years. Our family has grown, so we need the Acorn cabin with the loft. The smell alone on entering the Amish-made cabin is enough to make you feel amazing. The decor is fantastic, the feel is cozy, you just love to be there! The location is ridiculously close to the Warren Dunes which is our main destination, but there are many great places nearby to explore and places to eat. … Our kids are always excited about going to the cabin, and it's dog friendly. This place books up FAST, so call early if you're planning a trip in the summer. The owners are some of the nicest people you'll ever meet; they'll take care of you…"),
    dict(name="Madelaine M.", trip="Couple's getaway", source="Google", rating=5,
         pull="We got engaged at the local beach",
         text="We spent Labor Day weekend here and got engaged at the local beach during the weekend! It was a beautiful cabin, cozy for just the 2 of us, with super cute details, a comfortable bed, and we had a great time! Not far off the busy road but you cannot tell when you step out your door. We will definitely be back!"),
    dict(name="Candice J.", trip="Couple's getaway", source="Google", rating=5,
         pull="Quiet, beautiful, clean and comfortable",
         text="These were the best! The location was quiet and beautiful, cabins were darling, clean, and comfortable. The owners were great and easy to reach with questions. We will definitely keep this on our list of best getaways and are grateful for the memories of campfires and beautiful Michigan."),
    dict(name="Melanie T.", trip="Couple's getaway", source="Google", rating=5,
         pull="We asked to stay a second night",
         text="What a gem of a find! Traveling thru and needed a place to stay for the night. We fell in love with these cute, cozy cabins and asked to stay a second night. Can't wait to do more exploring of the area. Hosts provided wonderful communication with us."),
]
