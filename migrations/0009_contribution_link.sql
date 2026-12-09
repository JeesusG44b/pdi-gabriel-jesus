-- Link do projeto em cada contribuição (repositório, página ou documento público).
ALTER TABLE contributions ADD COLUMN link TEXT;

-- O site do PDI é público no GitHub: já nasce com o link.
UPDATE contributions
SET link = 'https://github.com/JeesusG44b/pdi-gabriel-jesus'
WHERE id = 'site-pdi' AND link IS NULL;
