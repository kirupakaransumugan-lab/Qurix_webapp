"""Starter products. "python -m app.setup_db" copies these into MySQL once, when the products table is empty.
After that the shop reads MySQL: change products there (see README.md), not here. Newest first.

  id        short unique name; never reuse or change it (carts remember it)
  category  groups the product; a new category appears in the shop by itself
  price     in LKR, or None to show "Ask for price"
  inStock   False shows "Out of stock" and turns off Add to Cart
  badge     optional small label on the photo, e.g. "New"
  imageUrl  optional, a file in frontend/public/products/
  rating, reviews   optional. Only use real customer reviews.

SAMPLE DATA from the shop design: check every name, price and stock status before going live.
"""
PRODUCTS = [
    {"id": "phone-stand", "name": "Adjustable Phone Stand", "category": "3D Printed", "description": "3D Printed · PLA / PETG", "price": 1200, "inStock": True, "imageUrl": "/products/phone-stand.webp"},
    {"id": "motor-mount-a", "name": "CNC Motor Mount (Type-A)", "category": "CNC Parts", "description": "CNC Metal Work · Aluminium", "price": 4500, "inStock": True, "imageUrl": "/products/motor-mount.webp"},
    {"id": "lathe-gear-shaft", "name": "Lathe Gear Shaft", "category": "Lathe Parts", "description": "Lathe Work · Mild Steel", "price": 6800, "inStock": True, "badge": "New", "imageUrl": "/products/gear-shaft.webp"},
    {"id": "l-bracket-hd", "name": "L-Bracket (Heavy Duty)", "category": "Fabricated", "description": "Welding & Fabrication · MS", "price": 2750, "inStock": True, "imageUrl": "/products/l-bracket.webp"},
    {"id": "filament-red", "name": "3D Printer Filament (Red)", "category": "Materials", "description": "Materials · 3D printing", "price": None, "inStock": True, "imageUrl": "/products/filament.webp"},
    {"id": "ball-bearing", "name": "Ball Bearing", "category": "Materials", "description": "Materials · Spare part", "price": None, "inStock": True, "imageUrl": "/products/bearing.webp"},
    {"id": "lattice-vase", "name": "Lattice Vase", "category": "3D Printed", "description": "3D Printed · Decor", "price": None, "inStock": True, "imageUrl": "/products/lattice-vase.webp"},
    {"id": "electronics-kit", "name": "Electronics Kit", "category": "Kits & Modules", "description": "Kits & Modules · Electronics", "price": None, "inStock": True, "badge": "Kit", "imageUrl": "/products/electronics-kit.webp"},
]
