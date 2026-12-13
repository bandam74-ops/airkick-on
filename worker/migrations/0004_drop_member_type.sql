-- Membership is a single type now; grades (premium / ambassador) are the only distinction
ALTER TABLE users DROP COLUMN member_type;
