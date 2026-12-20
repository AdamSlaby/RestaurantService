INSERT INTO unit (unit_id, name) VALUES
    (1, 'kg'),
    (2, 'dag'),
    (3, 'g'),
    (4, 'l'),
    (5, 'ml');

SELECT setval(pg_get_serial_sequence('unit', 'unit_id'), (SELECT max(unit_id) FROM unit));
