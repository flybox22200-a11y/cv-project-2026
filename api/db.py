import os

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

sb: Client = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
