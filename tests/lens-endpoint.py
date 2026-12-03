import io,json,os,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from lens_endpoint import endpoint_for, verify_ship, PUBLISHER
class Endpoints(unittest.TestCase):
 def test_current_mapping_and_stopped_ship(self):
  with tempfile.TemporaryDirectory() as temp, patch.dict(os.environ,{},clear=True):
   p=Path(temp)/'ships.json';p.write_text(json.dumps([{'name':'habryl-ragdus-dozzod-sarhut','status':'running','loopbackPort':12321},{'name':PUBLISHER[1:],'status':'running','loopbackPort':12322}]))
   self.assertEqual(endpoint_for(PUBLISHER,p),'http://127.0.0.1:12322')
   p.write_text(json.dumps([{'name':PUBLISHER[1:],'status':'stopped','loopbackPort':12321}]))
   with self.assertRaises(SystemExit):endpoint_for(PUBLISHER,p)
 def test_override_still_requires_identity(self):
  with patch.dict(os.environ,{'URSKETCH_LENS_URL':'http://127.0.0.1:12321'}):self.assertEqual(endpoint_for(PUBLISHER),'http://127.0.0.1:12321')
  with patch('urllib.request.urlopen',return_value=io.BytesIO(json.dumps('~habryl-ragdus-dozzod-sarhut\n').encode())):
   with self.assertRaises(SystemExit):verify_ship('http://127.0.0.1:12321',PUBLISHER)
  with patch('urllib.request.urlopen',return_value=io.BytesIO(json.dumps(PUBLISHER+'\n').encode())):verify_ship('http://127.0.0.1:12322',PUBLISHER)
unittest.main()
