import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_jsonc(path):
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"^\s*//.*$", "", text, flags=re.MULTILINE)
    return json.loads(text)


class DeploymentConfigTests(unittest.TestCase):
    def test_custom_domains_point_at_wheretonext(self):
        config = load_jsonc(ROOT / "wrangler.jsonc")
        staging = [r["pattern"] for r in config["env"]["staging"]["routes"]]
        production = [r["pattern"] for r in config["env"]["production"]["routes"]]
        self.assertEqual(staging, ["staging-wheretonext.pro"])
        self.assertEqual(production, ["wheretonext.pro"])

    def test_deploy_workflow_checks_the_same_hosts(self):
        workflow = (ROOT / ".github" / "workflows" / "review-deployment.yml").read_text(encoding="utf-8")
        hosts = set(re.findall(r"https://([a-z0-9.-]+)", workflow))
        self.assertTrue({"staging-wheretonext.pro", "wheretonext.pro"}.issubset(hosts))
        self.assertNotIn("offthegroundrunning", workflow)

    def test_manifest_uses_product_name(self):
        manifest = json.loads((ROOT / "public" / "manifest.webmanifest").read_text(encoding="utf-8"))
        self.assertEqual(manifest["name"], "Where To Next")


if __name__ == "__main__":
    unittest.main()
