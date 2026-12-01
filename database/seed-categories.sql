INSERT INTO "Category" ("name")
SELECT seed.name
FROM (
    VALUES
        ('Properties'),
        ('Quarry'),
        ('Equipment'),
        ('Spare Parts')
) AS seed(name)
WHERE NOT EXISTS (
    SELECT 1
    FROM "Category" AS existing
    WHERE existing.name = seed.name
      AND existing."parentId" IS NULL
);

INSERT INTO "Category" ("name", "parentId")
SELECT seed.child_name, roots.id
FROM (
    VALUES
        ('Properties', 'Residential Land'),
        ('Properties', 'Commercial Land'),
        ('Properties', 'Industrial Land'),
        ('Properties', 'Farm Land'),
        ('Properties', 'House'),
        ('Properties', 'Duplex'),
        ('Properties', 'Apartment'),
        ('Properties', 'Warehouse'),
        ('Properties', 'Factory'),
        ('Quarry', 'Quarry For Sale'),
        ('Quarry', 'Quarry For Lease'),
        ('Quarry', 'Granite Quarry'),
        ('Quarry', 'Limestone Quarry'),
        ('Quarry', 'Sand Quarry'),
        ('Quarry', 'Quarry Partnership'),
        ('Equipment', 'Excavators'),
        ('Equipment', 'Bulldozers'),
        ('Equipment', 'Wheel Loaders'),
        ('Equipment', 'Crushers'),
        ('Equipment', 'Generators'),
        ('Equipment', 'Dump Trucks'),
        ('Equipment', 'Forklifts'),
        ('Spare Parts', 'Excavator Parts'),
        ('Spare Parts', 'Bulldozer Parts'),
        ('Spare Parts', 'Crusher Parts'),
        ('Spare Parts', 'Generator Parts'),
        ('Spare Parts', 'Truck Parts'),
        ('Spare Parts', 'Loader Parts'),
        ('Spare Parts', 'Forklift Parts'),
        ('Spare Parts', 'Hydraulic Parts'),
        ('Spare Parts', 'Engine Parts'),
        ('Spare Parts', 'Undercarriage Parts'),
        ('Spare Parts', 'Filters & Lubricants'),
        ('Spare Parts', 'Tyres & Tracks'),
        ('Spare Parts', 'Other Parts')
) AS seed(root_name, child_name)
JOIN (
    SELECT DISTINCT ON (name) id, name
    FROM "Category"
    WHERE "parentId" IS NULL
    ORDER BY name, id
) AS roots ON roots.name = seed.root_name
WHERE NOT EXISTS (
    SELECT 1
    FROM "Category" AS existing
    WHERE existing.name = seed.child_name
      AND existing."parentId" = roots.id
);
