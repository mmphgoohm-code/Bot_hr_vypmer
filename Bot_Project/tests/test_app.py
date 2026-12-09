import json
import os
import tempfile
import unittest
from pathlib import Path

from app import create_app


class HighriseFlaskTestCase(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self.tmpdir.name, "test_bot_system.db")
        self.app = create_app({
            "TESTING": True,
            "DATABASE_PATH": self.db_path,
            "SECRET_KEY": "unit-test-secret-key",
            "REQUIRE_DASHBOARD_AUTH": False,
            "BOT_EXECUTION_MODE": "threaded",
            "GEMINI_API_KEY": "",
        })
        self.client = self.app.test_client()

    def tearDown(self):
        bm = self.app.extensions.get("bot_manager")
        if bm:
            bm.shutdown_all()
        self.tmpdir.cleanup()

    def test_frontend_and_static_assets(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        html = res.get_data(as_text=True)
        self.assertIn('dir="rtl"', html)
        self.assertIn("Highrise Multi-Bot System", html)
        self.assertIn("/static/js/index-DFFnYgX5.js", html)
        self.assertIn("/static/css/index-dYm1VGgo.css", html)

        for asset_url in (
            "/static/css/index-dYm1VGgo.css",
            "/static/js/index-DFFnYgX5.js",
            "/static/images/bot-logo.svg",
            "/highrise_bot_clothing_config.json",
            "/highrise_outfits.json",
        ):
            with self.client.get(asset_url) as r:
                self.assertEqual(r.status_code, 200, f"Asset failed: {asset_url}")
                _ = r.get_data()

    def test_health_endpoints(self):
        for ep in ("/api/ping", "/api/keepalive", "/api/health"):
            r = self.client.get(ep)
            self.assertEqual(r.status_code, 200)
            body = r.get_json()
            self.assertEqual(body["status"], "online")

    def test_bot_crud_and_sqlite_persistence_across_restart(self):
        # Create bot (skipProbe avoids live network dependency during unit test)
        create_res = self.client.post(
            "/api/bots",
            json={
                "name": "Test Bot Alpha",
                "apiToken": "dummy_token_1234567890",
                "roomUrl": "https://high.rs/room?id=6502d9364e627c343ea9ecf2",
                "skipProbe": True,
            },
        )
        self.assertEqual(create_res.status_code, 200)
        bot = create_res.get_json()
        bot_id = bot["id"]
        self.assertEqual(bot["roomId"], "6502d9364e627c343ea9ecf2")

        # Update bot & config
        upd_res = self.client.put(
            f"/api/bots/{bot_id}",
            json={"name": "Test Bot Updated", "skipProbe": True},
        )
        self.assertEqual(upd_res.status_code, 200)

        cfg_res = self.client.get(f"/api/bots/{bot_id}/config")
        self.assertEqual(cfg_res.status_code, 200)
        cfg = cfg_res.get_json()
        cfg["botHome"] = {"x": 4.5, "y": 1.0, "z": 8.2, "facing": "FrontRight"}
        put_cfg = self.client.put(f"/api/bots/{bot_id}/config", json=cfg)
        self.assertEqual(put_cfg.status_code, 200)

        # Save user alias
        alias_res = self.client.post(
            f"/api/bots/{bot_id}/aliases",
            json={"username": "PlayerOne", "alias": "الأول"},
        )
        self.assertEqual(alias_res.status_code, 200)
        self.assertIn("playerone", alias_res.get_json()["aliases"])

        # Simulate server restart by creating a brand-new Flask app pointing at same SQLite file
        app2 = create_app({
            "TESTING": True,
            "DATABASE_PATH": self.db_path,
            "SECRET_KEY": "unit-test-secret-key",
            "REQUIRE_DASHBOARD_AUTH": False,
        })
        client2 = app2.test_client()
        bots_after_restart = client2.get("/api/bots").get_json()
        self.assertEqual(len(bots_after_restart), 1)
        self.assertEqual(bots_after_restart[0]["name"], "Test Bot Updated")

        cfg_after = client2.get(f"/api/bots/{bot_id}/config").get_json()
        self.assertEqual(cfg_after["botHome"]["x"], 4.5)
        self.assertIn("playerone", cfg_after["userAliases"])

        # Export standalone Python runner
        runner_res = client2.get(f"/api/bots/{bot_id}/export-runner")
        self.assertEqual(runner_res.status_code, 200)
        runner_txt = runner_res.get_data(as_text=True)
        self.assertIn("ReactionRequest", runner_txt)
        self.assertNotIn("require('ws')", runner_txt)

        # Delete bot permanently and verify sync-backup does NOT resurrect it
        del_res = client2.delete(f"/api/bots/{bot_id}")
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(client2.get("/api/bots").get_json(), [])

        sync_res = client2.post("/api/bots/sync-backup", json={"bots": [bot], "configs": {}})
        self.assertEqual(sync_res.status_code, 200)
        self.assertEqual(len(sync_res.get_json()["bots"]), 0)

    def test_seeded_commands_emotes_outfits_and_crud(self):
        cmds = self.client.get("/api/commands").get_json()
        self.assertGreaterEqual(len(cmds), 10)

        new_cmd = self.client.post(
            "/api/commands",
            json={"nameAr": "اختبار", "triggers": ["تيست"], "responseTemplate": "أهلاً {sender}"},
        )
        self.assertEqual(new_cmd.status_code, 200)
        created_id = [c["id"] for c in new_cmd.get_json()["commands"] if c["nameAr"] == "اختبار"][0]
        del_cmd = self.client.delete(f"/api/commands/{created_id}")
        self.assertEqual(del_cmd.status_code, 200)

        emotes = self.client.get("/api/custom-emotes").get_json()
        self.assertGreaterEqual(len(emotes), 50)
        bad_emote = self.client.post("/api/custom-emotes", json={"id": 0, "emoteStringId": "dance-macarena"})
        self.assertEqual(bad_emote.status_code, 400)

        outfit_res = self.client.post(
            "/api/custom-outfits",
            json={"name": "طقم تجريبي", "num": 999, "itemIds": ["body-flesh", "shirt-test"]},
        )
        self.assertEqual(outfit_res.status_code, 200)
        oid = outfit_res.get_json()["id"]
        self.assertEqual(self.client.delete(f"/api/custom-outfits/{oid}").status_code, 200)

    def test_backup_export_import_and_legacy_migration(self):
        # Test backup export & import
        self.client.post(
            "/api/bots",
            json={
                "name": "Backup Bot",
                "apiToken": "tok_backup_1234",
                "roomUrl": "6502d9364e627c343ea9ecf2",
                "skipProbe": True,
            },
        )
        backup = self.client.get("/api/backup/export").get_json()
        self.assertEqual(backup["botsCount"], 1)

        # Fresh app imports backup
        fresh_db = os.path.join(self.tmpdir.name, "fresh.db")
        fresh_app = create_app({"TESTING": True, "DATABASE_PATH": fresh_db, "SECRET_KEY": "k2"})
        fc = fresh_app.test_client()
        imp = fc.post("/api/backup/import", json=backup)
        self.assertEqual(imp.status_code, 200)
        self.assertEqual(len(fc.get("/api/bots").get_json()), 1)

        # Test legacy JSON directory migration
        legacy_dir = Path(self.tmpdir.name) / "legacy_data"
        legacy_dir.mkdir(parents=True, exist_ok=True)
        (legacy_dir / "bots.json").write_text(
            json.dumps([
                {
                    "id": "bot_legacy1",
                    "name": "Legacy Bot",
                    "apiToken": "tok_legacy_9999",
                    "roomId": "6502d9364e627c343ea9ecf2",
                    "status": "stopped",
                }
            ]),
            encoding="utf-8",
        )
        (legacy_dir / "bot_data_bot_legacy1.json").write_text(
            json.dumps({"botHome": {"x": 2, "y": 3, "z": 4, "facing": "FrontLeft"}}),
            encoding="utf-8",
        )
        mig_res = fc.post("/api/database/migrate-json", json={"dataDir": str(legacy_dir)})
        self.assertEqual(mig_res.status_code, 200)
        self.assertEqual(mig_res.get_json()["stats"]["bots"], 1)
        self.assertEqual(fc.get("/api/bots/bot_legacy1/config").get_json()["botHome"]["y"], 3)

    def test_auth_and_rbac_enforcement(self):
        auth_db = os.path.join(self.tmpdir.name, "auth.db")
        auth_app = create_app({
            "TESTING": True,
            "DATABASE_PATH": auth_db,
            "SECRET_KEY": "auth-test-secret",
            "REQUIRE_DASHBOARD_AUTH": True,
        })
        c = auth_app.test_client()

        # Protected API rejects unauthenticated access
        self.assertEqual(c.get("/api/bots").status_code, 401)
        self.assertEqual(c.get("/api/auth/users").status_code, 401)

        # First registered user gets admin role
        r1 = c.post("/api/auth/register", json={"username": "bossadmin", "password": "password123"})
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r1.get_json()["user"]["role"], "admin")
        self.assertEqual(c.get("/api/bots").status_code, 200)
        self.assertEqual(c.get("/api/auth/users").status_code, 200)

        c.post("/api/auth/logout")
        self.assertEqual(c.get("/api/bots").status_code, 401)

        # Second registered user CANNOT escalate to admin
        r2 = c.post(
            "/api/auth/register",
            json={"username": "normalviewer", "password": "password123", "role": "admin"},
        )
        self.assertEqual(r2.status_code, 201)
        self.assertEqual(r2.get_json()["user"]["role"], "viewer")
        self.assertEqual(c.get("/api/auth/users").status_code, 403)

        # Invalid password rejected
        bad_login = c.post("/api/auth/login", json={"username": "bossadmin", "password": "wrong"})
        self.assertEqual(bad_login.status_code, 401)

    def test_wsgi_mode_command_queue_and_safe_errors(self):
        wsgi_db = os.path.join(self.tmpdir.name, "wsgi.db")
        wsgi_app = create_app({
            "TESTING": True,
            "DATABASE_PATH": wsgi_db,
            "SECRET_KEY": "wsgi-test-secret",
            "BOT_EXECUTION_MODE": "wsgi",
        })
        wc = wsgi_app.test_client()

        bot = wc.post(
            "/api/bots",
            json={"name": "WSGI Bot", "apiToken": "tok_wsgi_1234", "roomUrl": "6502d9364e627c343ea9ecf2", "skipProbe": True},
        ).get_json()
        bid = bot["id"]

        self.assertEqual(wc.post(f"/api/bots/{bid}/start").status_code, 200)
        act = wc.post(f"/api/bots/{bid}/action", json={"command": "chat", "payload": {"message": "مرحبا"}})
        self.assertEqual(act.status_code, 200)

        queued = wsgi_app.extensions["db"].claim_pending_commands(bid)
        self.assertEqual(len(queued), 1)
        self.assertEqual(queued[0]["command"], "chat")

        # SSE once=1 single-shot check
        sse_res = wc.get(f"/api/bots/{bid}/stream?once=1")
        self.assertEqual(sse_res.status_code, 200)
        self.assertIn("event: init_logs", sse_res.get_data(as_text=True))

        # 404 sanitized API error
        nf = wc.get("/api/does-not-exist")
        self.assertEqual(nf.status_code, 404)
        self.assertFalse(nf.get_json()["success"])


if __name__ == "__main__":
    unittest.main()
