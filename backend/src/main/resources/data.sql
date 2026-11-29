-- Equipment
INSERT INTO equipment (name, category, brand, daily_rate, description) VALUES
('Stratocaster Electric Guitar', 'Guitar',     'Fender',  25.00, 'Classic electric guitar'),
('P-125 Digital Piano',          'Keyboard',   'Yamaha',  40.00, '88-key weighted keys'),
('Export Series Drum Kit',       'Drums',      'Pearl',   60.00, '5-piece acoustic kit'),
('SM58 Microphone',              'Microphone', 'Shure',    8.00, 'Dynamic vocal mic'),
('Juno-DS61 Synthesizer',        'Keyboard',   'Roland',  35.00, '61-key synth');

-- Bookings (total_cost = daily rate x days, end date inclusive)
INSERT INTO bookings (equipment_id, customer_name, customer_email, postal_code, city, state, start_date, end_date, total_cost)
SELECT id, 'Jane Doe', 'jane@example.com', '17055', 'Mechanicsburg', 'PA', '2026-12-10', '2026-12-12', 75.00
FROM equipment WHERE name = 'Stratocaster Electric Guitar';

INSERT INTO bookings (equipment_id, customer_name, customer_email, postal_code, city, state, start_date, end_date, total_cost)
SELECT id, 'Sam Lee', 'sam@example.com', '17101', 'Harrisburg', 'PA', '2026-12-13', '2026-12-15', 75.00
FROM equipment WHERE name = 'Stratocaster Electric Guitar';

INSERT INTO bookings (equipment_id, customer_name, customer_email, postal_code, city, state, start_date, end_date, total_cost)
SELECT id, 'Maria Ortiz', 'maria@example.com', '17011', 'Camp Hill', 'PA', '2026-12-15', '2026-12-17', 120.00
FROM equipment WHERE name = 'P-125 Digital Piano';

INSERT INTO bookings (equipment_id, customer_name, customer_email, postal_code, city, state, start_date, end_date, total_cost)
SELECT id, 'Tom Brown', 'tom@example.com', '17050', 'Mechanicsburg', 'PA', '2026-12-20', '2026-12-20', 60.00
FROM equipment WHERE name = 'Export Series Drum Kit';