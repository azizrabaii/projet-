CREATE DATABASE IF NOT EXISTS pc_shop CHARACTER SET utf8mb4;
USE pc_shop;
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) NOT NULL, email VARCHAR(120) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE categories (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(60) NOT NULL);
CREATE TABLE products (id INT AUTO_INCREMENT PRIMARY KEY, category_id INT NOT NULL, name VARCHAR(120) NOT NULL, description VARCHAR(255), price DECIMAL(10,2) NOT NULL, stock INT NOT NULL DEFAULT 0, FOREIGN KEY (category_id) REFERENCES categories(id));
CREATE TABLE orders (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, total DECIMAL(10,2) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE order_items (id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, product_id INT NOT NULL, quantity INT NOT NULL, price DECIMAL(10,2) NOT NULL, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (product_id) REFERENCES products(id));
INSERT INTO categories (name) VALUES ('Processors'),('Graphics cards'),('Memory'),('Storage'),('Peripherals');
INSERT INTO products (category_id,name,description,price,stock) VALUES
(1,'Ryzen 7 7800X3D','8 cores, 3D V-Cache, AM5',399.00,15),
(1,'Core i5-14600K','14 cores, LGA1700',319.00,20),
(2,'GeForce RTX 4070 Super','12 GB GDDR6X',599.00,8),
(2,'Radeon RX 7800 XT','16 GB GDDR6',499.00,10),
(3,'DDR5 32 GB 6000 MHz','2 x 16 GB kit, CL30',119.00,40),
(3,'DDR4 16 GB 3200 MHz','2 x 8 GB kit',49.00,60),
(4,'NVMe SSD 1 TB','PCIe 4.0, 7000 MB/s read',79.00,50),
(4,'SATA SSD 500 GB','2.5 inch, 550 MB/s',39.00,70),
(5,'Mechanical keyboard','Hot-swap, red switches',69.00,30),
(5,'Gaming mouse 26K DPI','Wireless, 60 g',59.00,35),
(5,'27" 165 Hz monitor','QHD IPS, 1 ms',289.00,12);
