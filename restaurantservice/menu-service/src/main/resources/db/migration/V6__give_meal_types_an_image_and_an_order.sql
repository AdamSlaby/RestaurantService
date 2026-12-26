ALTER TABLE type ADD COLUMN image_key varchar(64);
ALTER TABLE type ADD COLUMN display_order integer;

UPDATE type SET display_order = type_id;

UPDATE type SET image_key = CASE type_id
    WHEN 1 THEN 'type-soups.jpg'
    WHEN 2 THEN 'type-main-courses.jpg'
    WHEN 3 THEN 'type-fish.jpg'
    WHEN 4 THEN 'type-salads.jpg'
    WHEN 5 THEN 'type-desserts.jpg'
    WHEN 6 THEN 'type-beverages.jpg'
    ELSE 'type-default.jpg'
END;

ALTER TABLE type ALTER COLUMN image_key SET NOT NULL;
ALTER TABLE type ALTER COLUMN display_order SET NOT NULL;
