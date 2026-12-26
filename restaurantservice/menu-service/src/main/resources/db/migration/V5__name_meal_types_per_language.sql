CREATE TABLE type_name (
    type_id integer NOT NULL,
    language varchar(2) NOT NULL,
    name varchar(16) NOT NULL,
    CONSTRAINT type_name_pk PRIMARY KEY (type_id, language),
    CONSTRAINT type_name_type_fk FOREIGN KEY (type_id) REFERENCES type (type_id) ON DELETE CASCADE
);

INSERT INTO type_name (type_id, language, name)
SELECT type_id, 'PL', name FROM type
UNION ALL
SELECT type_id, 'EN', CASE name
    WHEN 'Zupy' THEN 'Soups'
    WHEN 'Dania główne' THEN 'Main courses'
    WHEN 'Ryby' THEN 'Fish'
    WHEN 'Sałatki' THEN 'Salads'
    WHEN 'Desery' THEN 'Desserts'
    WHEN 'Napoje' THEN 'Beverages'
    ELSE name
END FROM type;

ALTER TABLE type DROP COLUMN name;
