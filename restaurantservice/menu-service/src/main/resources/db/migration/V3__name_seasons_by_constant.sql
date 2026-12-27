UPDATE menu
SET season = CASE season
    WHEN 'Zima' THEN 'WINTER'
    WHEN 'Wiosna' THEN 'SPRING'
    WHEN 'Lato' THEN 'SUMMER'
    WHEN 'Jesień' THEN 'AUTUMN'
    ELSE season
END;

ALTER TABLE menu ADD CONSTRAINT menu_season_ck CHECK (season IN ('WINTER', 'SPRING', 'SUMMER', 'AUTUMN'));
