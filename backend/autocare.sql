-- AutoPulse AI SQLite dump
-- Open this file in any IDE. The live app still uses autocare.db.
PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;

DROP TABLE IF EXISTS ai_recommendations;
CREATE TABLE ai_recommendations (
	id INTEGER NOT NULL, 
	vehicle_id INTEGER NOT NULL, 
	mileage_at_request INTEGER NOT NULL, 
	predicted_urgency VARCHAR(20) NOT NULL, 
	confidence_score FLOAT NOT NULL, 
	recommended_package_ids JSON NOT NULL, 
	predictive_alerts JSON NOT NULL, 
	explanation_text TEXT NOT NULL, 
	engine_used VARCHAR(32) NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_ai_recommendations_urgency CHECK (predicted_urgency IN ('low', 'medium', 'high')), 
	CONSTRAINT ck_ai_recommendations_engine CHECK (engine_used IN ('hybrid_gemini', 'hybrid_ollama', 'ml_rule_fallback')), 
	FOREIGN KEY(vehicle_id) REFERENCES vehicles (id) ON DELETE CASCADE
);

DROP TABLE IF EXISTS bookings;
CREATE TABLE bookings (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	vehicle_id INTEGER NOT NULL, 
	center_id INTEGER NOT NULL, 
	package_id INTEGER NOT NULL, 
	scheduled_date DATE NOT NULL, 
	time_slot VARCHAR(8) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	total_price NUMERIC(10, 2) NOT NULL, 
	notes TEXT, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_bookings_status CHECK (status IN ('booked', 'checked_in', 'in_progress', 'quality_check', 'ready', 'completed', 'cancelled')), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(vehicle_id) REFERENCES vehicles (id) ON DELETE RESTRICT, 
	FOREIGN KEY(center_id) REFERENCES service_centers (id) ON DELETE RESTRICT, 
	FOREIGN KEY(package_id) REFERENCES service_packages (id) ON DELETE RESTRICT
);
INSERT INTO bookings (id, user_id, vehicle_id, center_id, package_id, scheduled_date, time_slot, status, total_price, notes, created_at) VALUES (1, 2, 1, 1, 3, '2026-12-19', '10:00', 'in_progress', 12500, 'Please inspect hybrid cooling and front brake squeal.', '2026-12-19 05:29:19.709007');
INSERT INTO bookings (id, user_id, vehicle_id, center_id, package_id, scheduled_date, time_slot, status, total_price, notes, created_at) VALUES (2, 2, 2, 2, 1, '2026-12-21', '14:00', 'booked', 8900, 'Routine oil service before a highway trip.', '2026-12-19 05:29:19.709009');
INSERT INTO bookings (id, user_id, vehicle_id, center_id, package_id, scheduled_date, time_slot, status, total_price, notes, created_at) VALUES (3, 2, 2, 3, 4, '2026-12-07', '09:00', 'completed', 9800, 'Completed alignment after uneven highway wear.', '2026-12-19 05:29:19.709011');

DROP TABLE IF EXISTS notifications;
CREATE TABLE notifications (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	booking_id INTEGER, 
	type VARCHAR(32) NOT NULL, 
	title VARCHAR(160) NOT NULL, 
	message TEXT NOT NULL, 
	is_read BOOLEAN NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_notifications_type CHECK (type IN ('reminder', 'status_update', 'predictive_alert')), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(booking_id) REFERENCES bookings (id) ON DELETE SET NULL
);
INSERT INTO notifications (id, user_id, booking_id, type, title, message, is_read, created_at) VALUES (1, 2, 1, 'status_update', 'Service in progress', 'Your Toyota Aqua is now in the bay at AutoPulse Kollupitiya.', 0, '2026-12-19 05:29:19.710455');
INSERT INTO notifications (id, user_id, booking_id, type, title, message, is_read, created_at) VALUES (2, 2, 2, 'reminder', 'Upcoming service reminder', 'Your Honda Civic is booked in 2 days at 14:00 at AutoPulse Nugegoda.', 0, '2026-12-19 05:29:19.710457');
INSERT INTO notifications (id, user_id, booking_id, type, title, message, is_read, created_at) VALUES (3, 2, NULL, 'predictive_alert', 'Hybrid battery and brake check advised', 'At 68,500 km with city driving, the Aqua is due for a hybrid cooling and brake inspection.', 0, '2026-12-19 05:29:19.710457');

DROP TABLE IF EXISTS service_centers;
CREATE TABLE service_centers (
	id INTEGER NOT NULL, 
	name VARCHAR(160) NOT NULL, 
	address VARCHAR(255) NOT NULL, 
	phone VARCHAR(32), 
	latitude FLOAT NOT NULL, 
	longitude FLOAT NOT NULL, 
	max_slots_per_hour INTEGER NOT NULL, 
	rating FLOAT NOT NULL, 
	PRIMARY KEY (id)
);
INSERT INTO service_centers (id, name, address, phone, latitude, longitude, max_slots_per_hour, rating) VALUES (1, 'AutoPulse Kollupitiya', '215 Galle Road, Colombo 03 (Kollupitiya)', '+94 11 257 3101', 6.9108, 79.8496, 3, 4.8);
INSERT INTO service_centers (id, name, address, phone, latitude, longitude, max_slots_per_hour, rating) VALUES (2, 'AutoPulse Nugegoda', '128 High Level Road, Nugegoda', '+94 11 281 4402', 6.8649, 79.8997, 4, 4.6);
INSERT INTO service_centers (id, name, address, phone, latitude, longitude, max_slots_per_hour, rating) VALUES (3, 'AutoPulse Rajagiriya', '346 Kotte Road, Rajagiriya', '+94 11 286 5503', 6.9094, 79.8943, 3, 4.7);
INSERT INTO service_centers (id, name, address, phone, latitude, longitude, max_slots_per_hour, rating) VALUES (4, 'AutoPulse Dehiwala', '88 Galle Road, Dehiwala', '+94 11 273 6604', 6.8511, 79.8653, 3, 4.5);
INSERT INTO service_centers (id, name, address, phone, latitude, longitude, max_slots_per_hour, rating) VALUES (5, 'AutoPulse Malabe', '410 New Kandy Road, Malabe', '+94 11 241 7705', 6.9061, 79.9547, 2, 4.4);

DROP TABLE IF EXISTS service_packages;
CREATE TABLE service_packages (
	id INTEGER NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	category VARCHAR(80) NOT NULL, 
	description TEXT, 
	base_price NUMERIC(10, 2) NOT NULL, 
	duration_mins INTEGER NOT NULL, 
	recommended_interval_km INTEGER, 
	included_items JSON NOT NULL, 
	PRIMARY KEY (id)
);
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (1, 'Express Oil & Filter Change', 'oil', 'Quick engine oil and filter replacement with a fluid top-up.', 8900, 40, 10000, '["Engine oil", "Oil filter", "Fluid top-up", "Courtesy inspection"]');
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (2, 'Full Engine Tune-Up', 'tuneup', 'Spark plugs, air filter, throttle clean, and engine health scan.', 18500, 90, 20000, '["Spark plugs", "Air filter", "Throttle clean", "OBD scan"]');
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (3, 'Brake & Suspension Inspection', 'brakes', 'Pad, rotor, bushing, and shock inspection with a written wear report.', 12500, 75, 20000, '["Pad measurement", "Rotor check", "Bushing inspection", "Shock test"]');
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (4, 'Tire Rotation & Alignment', 'tires', 'Rotate all four tires, set pressures, and correct wheel alignment.', 9800, 60, 10000, '["Rotation", "Pressure set", "Alignment", "Tread report"]');
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (5, 'Comprehensive 40,000 km Major Service', 'major', 'Major interval service covering fluids, filters, brakes, and a full inspection.', 42000, 180, 40000, '["Oil and filters", "Brake inspection", "Coolant check", "Full report"]');
INSERT INTO service_packages (id, name, category, description, base_price, duration_mins, recommended_interval_km, included_items) VALUES (6, 'AC & Hybrid Cooling Service', 'hybrid', 'Cabin AC performance check plus hybrid battery cooling-system inspection.', 16500, 80, 20000, '["AC performance test", "Cabin filter", "Hybrid cooling fan check", "Battery vent clean"]');

DROP TABLE IF EXISTS users;
CREATE TABLE users (
	id INTEGER NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	phone VARCHAR(32), 
	role VARCHAR(20) NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_users_role CHECK (role IN ('customer', 'admin'))
);
INSERT INTO users (id, name, email, password_hash, phone, role, created_at) VALUES (1, 'AutoPulse Admin', 'admin@autopulse.lk', '$2b$12$FAgOUWdYoLZ6SrIMyCSiTe8A6pIjSeZqgcdf/GQDIieHS2qbZsKym', '+94 77 000 0001', 'admin', '2026-12-19 05:29:19.703037');
INSERT INTO users (id, name, email, password_hash, phone, role, created_at) VALUES (2, 'Kasun Perera', 'kasun@autopulse.lk', '$2b$12$T9Z8fO/7m0EyDrLpHeqk1Oq2aO6G.YG9TVsDhnLFZpIrVJ/HDQ5Nm', '+94 77 123 4567', 'customer', '2026-12-19 05:29:19.703042');

DROP TABLE IF EXISTS vehicles;
CREATE TABLE vehicles (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	make VARCHAR(80) NOT NULL, 
	model VARCHAR(80) NOT NULL, 
	year INTEGER NOT NULL, 
	license_plate VARCHAR(32) NOT NULL, 
	current_mileage_km INTEGER NOT NULL, 
	driving_habit VARCHAR(20) NOT NULL, 
	last_service_date DATE, 
	last_service_mileage_km INTEGER, 
	service_history_notes TEXT, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_vehicles_driving_habit CHECK (driving_habit IN ('city', 'highway', 'mixed')), 
	CONSTRAINT uq_vehicles_license_plate UNIQUE (license_plate), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
INSERT INTO vehicles (id, user_id, make, model, year, license_plate, current_mileage_km, driving_habit, last_service_date, last_service_mileage_km, service_history_notes) VALUES (1, 2, 'Toyota', 'Aqua', 2019, 'WP CAB-1954', 68500, 'city', '2026-03-19', 59000, 'Daily Colombo city driving. Hybrid battery cooling fan is noisy in traffic. Front brakes squeal when stopping. AC weaker at idle.');
INSERT INTO vehicles (id, user_id, make, model, year, license_plate, current_mileage_km, driving_habit, last_service_date, last_service_mileage_km, service_history_notes) VALUES (2, 2, 'Honda', 'Civic', 2021, 'WP CAD-2219', 24200, 'highway', '2026-09-19', 22000, 'Mostly highway commuting. Last service was routine and no warnings.');

CREATE INDEX ix_ai_recommendations_vehicle_id ON ai_recommendations (vehicle_id);
CREATE INDEX ix_bookings_center_id ON bookings (center_id);
CREATE INDEX ix_bookings_package_id ON bookings (package_id);
CREATE INDEX ix_bookings_scheduled_date ON bookings (scheduled_date);
CREATE INDEX ix_bookings_status ON bookings (status);
CREATE INDEX ix_bookings_user_id ON bookings (user_id);
CREATE INDEX ix_bookings_vehicle_id ON bookings (vehicle_id);
CREATE INDEX ix_notifications_booking_id ON notifications (booking_id);
CREATE INDEX ix_notifications_user_id ON notifications (user_id);
CREATE INDEX ix_service_packages_category ON service_packages (category);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE INDEX ix_vehicles_user_id ON vehicles (user_id);

COMMIT;
PRAGMA foreign_keys=ON;
