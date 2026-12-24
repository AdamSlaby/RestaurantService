ALTER TABLE type RENAME COLUMN name TO name_pl;
ALTER TABLE type ADD COLUMN name_en varchar(16);

UPDATE type SET name_en = CASE name_pl
    WHEN 'Zupy' THEN 'Soups'
    WHEN 'Dania główne' THEN 'Main courses'
    WHEN 'Ryby' THEN 'Fish'
    WHEN 'Sałatki' THEN 'Salads'
    WHEN 'Desery' THEN 'Desserts'
    WHEN 'Napoje' THEN 'Beverages'
    ELSE name_pl
END;

ALTER TABLE type ALTER COLUMN name_en SET NOT NULL;
