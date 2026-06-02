import firebase_admin
from firebase_admin import credentials, firestore
from utils.config import FIRESTORE_CREDENTIALS

cred = credentials.Certificate(FIRESTORE_CREDENTIALS)
firebase_admin.initialize_app(cred)

db = firestore.client()

def save_user_profile(user_profile):
    doc_ref = db.collection("user_profiles").document(user_profile.user_id)
    doc_ref.set(user_profile.to_dict())

def get_user_profile(user_id):
    doc_ref = db.collection("user_profiles").document(user_id)
    return doc_ref.get().to_dict() if doc_ref.get().exists else None
