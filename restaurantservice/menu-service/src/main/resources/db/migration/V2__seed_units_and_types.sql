INSERT INTO unit (unit_id, name) VALUES
    (1, 'kg'),
    (2, 'dag'),
    (3, 'g'),
    (4, 'l'),
    (5, 'ml');

SELECT setval(pg_get_serial_sequence('unit', 'unit_id'), (SELECT max(unit_id) FROM unit));

INSERT INTO type (type_id, name) VALUES
    (1, 'Zupy'),
    (2, 'Dania główne'),
    (3, 'Ryby'),
    (4, 'Sałatki'),
    (5, 'Desery'),
    (6, 'Napoje');

SELECT setval(pg_get_serial_sequence('type', 'type_id'), (SELECT max(type_id) FROM type));
