CREATE CONSTRAINT sodpub_entity_id IF NOT EXISTS FOR (n:SodpubEntity) REQUIRE n.id IS UNIQUE;
