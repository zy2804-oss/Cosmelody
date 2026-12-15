CREATE TABLE api_limits (
  scope TEXT PRIMARY KEY NOT NULL CHECK (scope IN ('model', 'traffic')),
  period INTEGER NOT NULL,
  calls INTEGER NOT NULL CHECK (calls > 0),
  clients TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(clients))
);
