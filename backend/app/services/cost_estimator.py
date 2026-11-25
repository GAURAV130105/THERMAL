"""
Construction Cost Estimator for THERMA·LADAKH
Estimates total shelter construction cost based on:
- Geometry (L x W x H, shape)
- Material choices (wall, roof, floor, glazing)
- Labour and logistics for Ladakh high-altitude region
All prices are in Indian Rupees (INR), 2024-2025 Ladakh market rates.
"""

# ─── Material Unit Costs (INR per m³ of material volume) ───────────────────────
MATERIAL_COST_PER_M3 = {
    "mud_brick":               4_500,
    "rammed_earth":            2_800,
    "dense_concrete":         12_000,
    "granite_stone":           3_500,
    "limestone_stone":         3_200,
    "eps_insulation":         18_000,
    "mineral_wool":           22_000,
    "mud_eps_composite":       9_500,
    "concrete_wool_composite": 16_000,
    "trombe_wall":            13_500,
    "softwood_timber":         9_000,
    "compressed_earth_block":  5_500,
    "single_glazing":         28_000,
    "double_glazing":         55_000,
    "polycarbonate":          20_000,
}

# ─── Glazing Unit Costs (INR per m² of glazed area) ──────────────────────────
GLAZING_COST_PER_M2 = {
    "single_glazing":    900,
    "double_glazing":  2_800,
    "polycarbonate":   1_200,
}

# ─── Labour Rates (INR per m² of surface area, Ladakh 2024) ──────────────────
LABOUR_COST_PER_M2 = {
    "mud_brick":               650,
    "rammed_earth":            800,
    "dense_concrete":          950,
    "granite_stone":           900,
    "limestone_stone":         850,
    "eps_insulation":          400,
    "mineral_wool":            450,
    "mud_eps_composite":       900,
    "concrete_wool_composite": 1_000,
    "trombe_wall":            1_100,
    "softwood_timber":         750,
    "compressed_earth_block":  700,
    "single_glazing":          350,
    "double_glazing":          550,
    "polycarbonate":           300,
}

LOGISTICS_SURCHARGE_PCT = 0.35   # 35% high-altitude freight surcharge
FOUNDATION_COST_PER_M2 = 2_200   # Rubble stone footing + plinth
ROOF_FINISH_COST_PER_M2 = 850    # Mud plaster + waterproofing
MISC_COST_PER_M2 = 800           # Electrical rough-in, door frames, ventilation
DOOR_COST_EACH = 8_500           # Solid wood door + frame
CONTINGENCY_PCT = 0.10           # 10% contingency


def _wall_area(length_m, width_m, height_m, shape, openings):
    import math
    if shape == 'dome':
        r = (length_m + width_m) / 4.0
        gross = 2 * math.pi * r * height_m * 0.6
    else:
        gross = 2 * (length_m + width_m) * height_m
    opening_area = sum(
        o.get('width_m', o.get('width', 1.0)) *
        o.get('height_m', o.get('height', 1.2)) *
        o.get('count', 1)
        for o in openings
    )
    return max(0.0, gross - opening_area)


def _roof_area(length_m, width_m, shape):
    import math
    if shape == 'dome':
        r = (length_m + width_m) / 4.0
        return 2 * math.pi * r * r
    return length_m * width_m * 1.15


def _glazing_area(openings):
    glazing = {}
    for o in openings:
        if o.get('type', 'window') == 'window':
            mat = o.get('glazing_material_id', o.get('material_id', 'single_glazing'))
            area = (o.get('width_m', o.get('width', 1.0)) *
                    o.get('height_m', o.get('height', 1.2)) *
                    o.get('count', 1))
            glazing[mat] = glazing.get(mat, 0.0) + area
    return glazing


def _door_count(openings):
    return sum(o.get('count', 1) for o in openings if o.get('type') == 'door')


def estimate_cost(input_data: dict) -> dict:
    L = float(input_data.get('length_m', input_data.get('length', 6.0)))
    W = float(input_data.get('width_m',  input_data.get('width',  4.0)))
    H = float(input_data.get('height_m', input_data.get('height', 3.0)))
    shape    = input_data.get('shape', 'rectangular')
    openings = input_data.get('openings', [])

    wall_mat  = input_data.get('wall_material_id',  'mud_brick')
    wall_t    = float(input_data.get('wall_thickness_m',  input_data.get('wall_thickness',  0.30)))
    roof_mat  = input_data.get('roof_material_id',  'mud_brick')
    roof_t    = float(input_data.get('roof_thickness_m',  input_data.get('roof_thickness',  0.20)))
    floor_mat = input_data.get('floor_material_id', 'rammed_earth')
    floor_t   = float(input_data.get('floor_thickness_m', input_data.get('floor_thickness', 0.15)))

    wall_area  = _wall_area(L, W, H, shape, openings)
    roof_area  = _roof_area(L, W, shape)
    floor_area = L * W
    glazing    = _glazing_area(openings)
    doors      = _door_count(openings)

    wall_vol  = wall_area  * wall_t
    roof_vol  = roof_area  * roof_t
    floor_vol = floor_area * floor_t

    wall_mat_cost  = wall_vol  * MATERIAL_COST_PER_M3.get(wall_mat,  8_000)
    roof_mat_cost  = roof_vol  * MATERIAL_COST_PER_M3.get(roof_mat,  8_000)
    floor_mat_cost = floor_vol * MATERIAL_COST_PER_M3.get(floor_mat, 5_000)
    glazing_cost   = sum(GLAZING_COST_PER_M2.get(mid, 1_500) * a for mid, a in glazing.items())
    door_cost      = doors * DOOR_COST_EACH
    total_mat_cost = wall_mat_cost + roof_mat_cost + floor_mat_cost + glazing_cost + door_cost

    logistics_cost = total_mat_cost * LOGISTICS_SURCHARGE_PCT

    wall_labour  = wall_area  * LABOUR_COST_PER_M2.get(wall_mat,  750)
    roof_labour  = roof_area  * LABOUR_COST_PER_M2.get(roof_mat,  750)
    floor_labour = floor_area * LABOUR_COST_PER_M2.get(floor_mat, 600)
    glaz_labour  = sum(a * LABOUR_COST_PER_M2.get(mid, 400) for mid, a in glazing.items())
    door_labour  = doors * 500
    total_labour = wall_labour + roof_labour + floor_labour + glaz_labour + door_labour

    foundation_cost  = floor_area * FOUNDATION_COST_PER_M2
    roof_finish_cost = roof_area  * ROOF_FINISH_COST_PER_M2
    misc_cost        = floor_area * MISC_COST_PER_M2

    subtotal    = total_mat_cost + logistics_cost + total_labour + foundation_cost + roof_finish_cost + misc_cost
    contingency = subtotal * CONTINGENCY_PCT
    grand_total = subtotal + contingency
    cost_per_m2 = grand_total / floor_area if floor_area > 0 else 0.0

    return {
        "floor_area_m2":       round(floor_area, 2),
        "wall_area_m2":        round(wall_area,  2),
        "roof_area_m2":        round(roof_area,  2),
        "total_glazing_m2":    round(sum(glazing.values()), 2),
        "door_count":          doors,
        "wall_material_cost":  round(wall_mat_cost),
        "roof_material_cost":  round(roof_mat_cost),
        "floor_material_cost": round(floor_mat_cost),
        "glazing_cost":        round(glazing_cost),
        "door_cost":           round(door_cost),
        "total_material_cost": round(total_mat_cost),
        "logistics_surcharge": round(logistics_cost),
        "total_labour_cost":   round(total_labour),
        "foundation_cost":     round(foundation_cost),
        "roof_finish_cost":    round(roof_finish_cost),
        "misc_cost":           round(misc_cost),
        "subtotal":            round(subtotal),
        "contingency":         round(contingency),
        "grand_total_INR":     round(grand_total),
        "cost_per_m2_INR":     round(cost_per_m2),
        "currency":            "INR",
        "price_basis":         "Ladakh market rates 2024-2025 (incl. 35% high-altitude logistics surcharge)",
        "note":                "Indicative estimate. Actual costs vary by site access, season & contractor.",
    }
