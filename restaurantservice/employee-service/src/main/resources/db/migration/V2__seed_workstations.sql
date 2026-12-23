INSERT INTO workstation (workstation_id, name) VALUES
    (1, 'Szef kuchni'),
    (2, 'Menedżer'),
    (3, 'Administrator'),
    (4, 'Zastępca szefa kuchni'),
    (5, 'Kucharz'),
    (6, 'Asystent kucharzy'),
    (7, 'Zespół sprzątający'),
    (8, 'Kelner'),
    (9, 'Recepcjonista'),
    (10, 'Kierownik kuchni');

SELECT setval(pg_get_serial_sequence('workstation', 'workstation_id'), (SELECT max(workstation_id) FROM workstation));
