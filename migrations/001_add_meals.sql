-- ==========================================
-- MEALS
-- ==========================================

CREATE TABLE meals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    archived BOOLEAN NOT NULL
);

-- Explicit IDs keep the predefined meal IDs stable.
INSERT INTO meals (id, name, archived)
VALUES
    (0, 'Snacks', FALSE),
    (1, 'Breakfast', FALSE),
    (2, 'Lunch', FALSE),
    (3, 'Dinner', FALSE);


-- ==========================================
-- REBUILD DIARY ENTRIES
-- ==========================================

-- SQLite cannot add a column with a PRIMARY KEY constraint
-- using ALTER TABLE, so the diary tables must be rebuilt.

CREATE TABLE food_entries_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    serving_option_id INTEGER NOT NULL
        REFERENCES serving_options(id) ON DELETE RESTRICT,

    meal_id INTEGER NOT NULL
        REFERENCES meals(id) ON DELETE RESTRICT,

    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    quantity REAL NOT NULL
        CHECK (quantity > 0)
);

CREATE TABLE recipe_entries_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    serving_option_id INTEGER NOT NULL
        REFERENCES serving_options(id) ON DELETE RESTRICT,

    meal_id INTEGER NOT NULL
        REFERENCES meals(id) ON DELETE RESTRICT,

    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    quantity REAL NOT NULL
        CHECK (quantity > 0)
);


-- Copy all existing entries into the replacement tables.
-- Existing entries are assigned to Snacks (meal ID 0).

INSERT INTO food_entries_new (
    id,
    serving_option_id,
    meal_id,
    logged_at,
    quantity
)
SELECT
    id,
    serving_option_id,
    0,
    logged_at,
    quantity
FROM food_entries;

INSERT INTO recipe_entries_new (
    id,
    serving_option_id,
    meal_id,
    logged_at,
    quantity
)
SELECT
    id,
    serving_option_id,
    0,
    logged_at,
    quantity
FROM recipe_entries;


-- Drop the old tables and their associated indexes and triggers.
DROP TABLE food_entries;
DROP TABLE recipe_entries;


-- Rename the replacement tables.
ALTER TABLE food_entries_new RENAME TO food_entries;
ALTER TABLE recipe_entries_new RENAME TO recipe_entries;


-- ==========================================
-- INDEXES
-- ==========================================

CREATE INDEX idx_food_entries_logged_at
    ON food_entries(logged_at);

CREATE INDEX idx_recipe_entries_logged_at
    ON recipe_entries(logged_at);


-- ==========================================
-- TRIGGERS
-- ==========================================

CREATE TRIGGER trg_food_entries_validate_serving_option_insert
BEFORE INSERT ON food_entries
FOR EACH ROW
WHEN NOT EXISTS (
    SELECT 1
    FROM serving_options
    WHERE id = NEW.serving_option_id
      AND food_id IS NOT NULL
      AND recipe_id IS NULL
)
BEGIN
    SELECT RAISE(ABORT, 'Serving option does not belong to a food.');
END;


CREATE TRIGGER trg_food_entries_validate_serving_option_update
BEFORE UPDATE OF serving_option_id ON food_entries
FOR EACH ROW
WHEN NOT EXISTS (
    SELECT 1
    FROM serving_options
    WHERE id = NEW.serving_option_id
      AND food_id IS NOT NULL
      AND recipe_id IS NULL
)
BEGIN
    SELECT RAISE(ABORT, 'Serving option does not belong to a food.');
END;


CREATE TRIGGER trg_recipe_entries_validate_serving_option_insert
BEFORE INSERT ON recipe_entries
FOR EACH ROW
WHEN NOT EXISTS (
    SELECT 1
    FROM serving_options
    WHERE id = NEW.serving_option_id
      AND recipe_id IS NOT NULL
      AND food_id IS NULL
)
BEGIN
    SELECT RAISE(ABORT, 'Serving option does not belong to a recipe.');
END;


CREATE TRIGGER trg_recipe_entries_validate_serving_option_update
BEFORE UPDATE OF serving_option_id ON recipe_entries
FOR EACH ROW
WHEN NOT EXISTS (
    SELECT 1
    FROM serving_options
    WHERE id = NEW.serving_option_id
      AND recipe_id IS NOT NULL
      AND food_id IS NULL
)
BEGIN
    SELECT RAISE(ABORT, 'Serving option does not belong to a recipe.');
END;
