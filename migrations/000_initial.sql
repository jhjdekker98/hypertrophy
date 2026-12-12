
-- ==========================================
-- FOOD TRACKING
-- ==========================================

CREATE TABLE foods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    description TEXT NOT NULL,

    -- Reference serving used for the stored nutritional information.
    -- Serving options can represent different quantities of this reference serving.
    serving_size REAL NOT NULL DEFAULT 100
        CHECK (serving_size > 0),
    serving_unit TEXT NOT NULL DEFAULT 'g',

    calories REAL NOT NULL,
    protein REAL NOT NULL DEFAULT 0,
    carbohydrates REAL NOT NULL DEFAULT 0,
    fat REAL NOT NULL DEFAULT 0,
    saturated_fat REAL,
    cholesterol REAL,
    sodium REAL,
    fibers REAL,
    sugars REAL,
    vit_a REAL,
    vit_c REAL,
    vit_d REAL,
    calcium REAL,
    iron REAL,
    potassium REAL,

    -- EANs must be unique when provided.
    ean TEXT UNIQUE,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    image TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE recipe_foods (
    recipe_id INTEGER NOT NULL
        REFERENCES recipes(id) ON DELETE CASCADE,
    food_id INTEGER NOT NULL
        REFERENCES foods(id) ON DELETE RESTRICT,

    -- Quantity is a multiplier of the ingredient's reference serving.
    quantity REAL NOT NULL
        CHECK (quantity > 0),

    position INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (recipe_id, food_id)
);


-- ==========================================
-- SERVING OPTIONS
-- ==========================================

CREATE TABLE serving_options (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Exactly one parent must be assigned:
    -- either a food or a recipe, never both or neither.
    food_id INTEGER REFERENCES foods(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,

    -- Displayed number and unit for this serving option.
    -- Example: 100 g, 1 container, 1 piece.
    option_number REAL NOT NULL DEFAULT 1
        CHECK (option_number > 0),
    option_unit TEXT NOT NULL DEFAULT 'g'
        CHECK (length(trim(option_unit)) > 0),

    -- Number of reference servings represented by one option.
    -- For example, a 450 g container of a food with a 100 g
    -- reference serving has a value of 4.5.
    default_servings_per_option REAL NOT NULL DEFAULT 1
        CHECK (default_servings_per_option > 0),

    CHECK (
        (food_id IS NOT NULL AND recipe_id IS NULL)
        OR
        (food_id IS NULL AND recipe_id IS NOT NULL)
    )
);

-- These indexes speed up retrieving all serving options belonging
-- to a particular food or recipe.
CREATE INDEX idx_serving_options_food
    ON serving_options(food_id);

CREATE INDEX idx_serving_options_recipe
    ON serving_options(recipe_id);


-- Prevent an existing serving option from being reassigned to
-- another food or recipe. Its definition remains editable.
-- This also prevents changing its parent while diary entries reference it.
CREATE TRIGGER trg_serving_options_prevent_owner_change
BEFORE UPDATE OF food_id, recipe_id ON serving_options
FOR EACH ROW
WHEN NEW.food_id IS NOT OLD.food_id
  OR NEW.recipe_id IS NOT OLD.recipe_id
BEGIN
    SELECT RAISE(ABORT, 'Cannot change serving option ownership.');
END;


-- ==========================================
-- DIARY ENTRIES
-- ==========================================

CREATE TABLE food_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- RESTRICT prevents deleting a serving option while it is
    -- referenced by a diary entry.
    serving_option_id INTEGER NOT NULL
        REFERENCES serving_options(id) ON DELETE RESTRICT,

    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Number of selected serving options logged.
    quantity REAL NOT NULL
        CHECK (quantity > 0)
);

CREATE INDEX idx_food_entries_logged_at
    ON food_entries(logged_at);


CREATE TABLE recipe_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- RESTRICT prevents deleting a serving option while it is
    -- referenced by a diary entry.
    serving_option_id INTEGER NOT NULL
        REFERENCES serving_options(id) ON DELETE RESTRICT,

    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Number of selected serving options logged.
    quantity REAL NOT NULL
        CHECK (quantity > 0)
);

CREATE INDEX idx_recipe_entries_logged_at
    ON recipe_entries(logged_at);


-- A foreign key alone cannot ensure that a food entry references
-- a food serving option rather than a recipe serving option.
-- These triggers enforce the correct ownership on insertion and update.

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


-- ==========================================
-- WORKOUT TRACKING
-- ==========================================

CREATE TABLE exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    image TEXT,
    bodyweight_share REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE muscle_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    image TEXT
);


CREATE TABLE muscles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    image TEXT,
    muscle_group_id INTEGER
        REFERENCES muscle_groups(id) ON DELETE CASCADE
);


CREATE TABLE exercise_muscle (
    exercise_id INTEGER NOT NULL
        REFERENCES exercises(id) ON DELETE CASCADE,
    muscle_id INTEGER NOT NULL
        REFERENCES muscles(id) ON DELETE CASCADE,

    role TEXT NOT NULL DEFAULT 'secondary'
        CHECK (role IN ('primary', 'secondary', 'tertiary')),

    PRIMARY KEY (exercise_id, muscle_id)
);


CREATE TABLE workout_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);


CREATE TABLE workout_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL
        REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL
        REFERENCES exercises(id),
    set_number INTEGER NOT NULL,
    repetitions INTEGER NOT NULL,
    weight_kg REAL NOT NULL DEFAULT 0,
    rir INTEGER,
    notes TEXT
);

-- These indexes speed up retrieving sets belonging to a session
-- and retrieving workout history for a particular exercise.
CREATE INDEX idx_workout_sets_session
    ON workout_sets(session_id);

CREATE INDEX idx_workout_sets_exercise
    ON workout_sets(exercise_id);


-- ==========================================
-- BODY MEASUREMENTS
-- ==========================================

CREATE TABLE body_measurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    measured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    weight_kg REAL,
    waist_cm REAL,
    chest_cm REAL,
    shoulder_cm REAL,
    neck_cm REAL,
    hips_cm REAL,
    upper_arms_cm REAL,
    lower_arms_cm REAL,
    upper_legs_cm REAL,
    lower_legs_cm REAL,
    body_fat_percentage REAL,
    body_fat_measurement_type TEXT,
    notes TEXT
);

-- Speeds up retrieving measurements in chronological order
-- and filtering measurements by date.
CREATE INDEX idx_body_measurements_measured_at
    ON body_measurements(measured_at);
