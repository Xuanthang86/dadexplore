-- Initial pricing seed matching DAD Explore reference rates (no hardcoded admin passwords).
-- Run scripts/bootstrap-admin.mjs to create your first super_admin user safely.

INSERT OR IGNORE INTO pricing_rules (id, entity_type, entity_id, pricing_mode, unit, amount_usd, original_amount_usd, needs_confirmation, note_en, note_vi)
VALUES
  ('tour-danang-city', 'tour', 'danang-city', 'fixed', 'per_person', 20, NULL, 1, 'Starting price per guest based on private car (4-7-9-16 seats).', 'Giá khởi điểm mỗi khách cho xe riêng (4-7-9-16 chỗ).'),
  ('tour-bana-hills', 'tour', 'bana-hills', 'fixed', 'per_person', 50, NULL, 1, 'Cable car ticket included. Exact total depends on group size & buffet option.', 'Đã gồm vé cáp treo. Giá cuối tùy số khách và buffet trưa.'),
  ('tour-hue-haivan', 'tour', 'hue-haivan', 'fixed', 'per_person', 30, NULL, 1, 'Starting price for private scenic route via Hai Van Pass.', 'Giá khởi điểm cho xe riêng qua đèo Hải Vân.'),
  ('tour-hoian', 'tour', 'hoian', 'fixed', 'per_person', 20, NULL, 1, 'Starting price for private round-trip transport and flexible timing.', 'Giá khởi điểm cho xe riêng khứ hồi linh hoạt.'),
  ('tour-combo', 'tour', 'combo', 'contact', 'package', NULL, NULL, 1, 'Contact for tailored 3-5 day Central Vietnam quote.', 'Liên hệ báo giá combo miền Trung 3-5 ngày.'),
  ('tour-custom', 'tour', 'custom', 'contact', 'package', NULL, NULL, 1, 'No preset price - custom quote prepared for your exact route.', 'Không áp giá cứng - báo giá theo lịch trình riêng.'),
  ('veh-car-4', 'vehicle', 'car-4', 'contact', 'per_vehicle', NULL, NULL, 1, 'Contact for route-based quote.', 'Liên hệ báo giá theo tuyến đường.'),
  ('veh-car-7', 'vehicle', 'car-7', 'contact', 'per_vehicle', NULL, NULL, 1, 'Contact for route-based quote.', 'Liên hệ báo giá theo tuyến đường.'),
  ('veh-car-9', 'vehicle', 'car-9', 'contact', 'per_vehicle', NULL, NULL, 1, 'Contact for route-based quote.', 'Liên hệ báo giá theo tuyến đường.'),
  ('veh-car-16', 'vehicle', 'car-16', 'contact', 'per_vehicle', NULL, NULL, 1, 'Contact for route-based quote.', 'Liên hệ báo giá theo tuyến đường.');

INSERT OR IGNORE INTO site_settings (key, value)
VALUES
  ('usd_to_vnd', '25000'),
  ('subscribers_label', '900+'),
  ('whatsapp_number', '84900000000'),
  ('contact_email', 'hello@dadexplore.com');
