-- Optional sample data. Run after 001_init.sql.
insert into journey_events (event_date, title, story) values
  ('2018-05-18', 'The Spark', 'The story of how it all began.'),
  ('2020-07-10', 'Connecting Hearts', 'The first online fan meet.'),
  ('2022-05-22', 'First Major Project', 'A community event the whole family remembers.');
insert into albums (title, category, event_date, description, is_public) values
  ('Diwali Celebrations', 'festival', '2025-11-01', 'A festive night filled with laughter and lights.', true),
  ('The Grand Anniversary', 'anniversary', '2025-12-11', 'Celebrating togetherness and love.', true);
insert into fanbook_notes (name, city, message, status) values
  ('Aria', 'Mumbai', 'Your stories feel like home to me.', 'approved'),
  ('Karan', 'Pune', 'Thank you for sharing your love with us.', 'approved');

-- After you create your login in Authentication > Users, make it a creator
-- (repeat for the second email):
-- insert into creators (user_id, display_name)
--   select id, 'Shivani' from auth.users where email = 'shivani@example.com';
