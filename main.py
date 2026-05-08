import os
import uuid
import random
import string
from datetime import datetime, timedelta
from typing import List, Optional, Union

from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import create_engine, Column, Integer, String, DateTime, ForeignKey, Text, Boolean, Enum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
from pydantic import BaseModel, EmailStr
from jose import JWTError, jwt
from passlib.context import CryptContext

# --- CONFIGURATION ---
SECRET_KEY = "HACKATHON_SUPER_SECRET"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 600
DATABASE_URL = "sqlite:///./healthcare.db" # Swap with "postgresql://user:pass@localhost/db"

# --- DB SETUP ---
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- MODELS ---
class User(Base):
    __tablename__ = "users"
    user_id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    phone = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String) # ROLE_DOCTOR, ROLE_PATIENT
    patient_id = Column(String, ForeignKey("patients.patient_id"), nullable=True)

class Patient(Base):
    __tablename__ = "patients"
    patient_id = Column(String, primary_key=True, index=True) # PAT-XXXXX
    name = Column(String)
    phone = Column(String)
    dob = Column(String)
    gender = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    consultations = relationship("Consultation", back_populates="patient")

class Consultation(Base):
    __tablename__ = "consultations"
    consultation_id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, ForeignKey("patients.patient_id"))
    doctor_id = Column(Integer, ForeignKey("users.user_id"))
    audio_url = Column(String, nullable=True)
    transcript = Column(Text, nullable=True)
    soap_note = Column(Text, nullable=True) # Stored as JSON string
    doctor_summary = Column(Text, nullable=True)
    patient_summary = Column(Text, nullable=True)
    date = Column(DateTime, default=datetime.utcnow)
    
    patient = relationship("Patient", back_populates="consultations")
    diagnoses = relationship("Diagnosis", back_populates="consultation")
    medications = relationship("Medication", back_populates="consultation")

class Diagnosis(Base):
    __tablename__ = "diagnoses"
    diagnosis_id = Column(Integer, primary_key=True, index=True)
    consultation_id = Column(Integer, ForeignKey("consultations.consultation_id"))
    diagnosis_name = Column(String)
    severity = Column(String)
    consultation = relationship("Consultation", back_populates="diagnoses")

class Medication(Base):
    __tablename__ = "medications"
    medication_id = Column(Integer, primary_key=True, index=True)
    consultation_id = Column(Integer, ForeignKey("consultations.consultation_id"))
    medicine_name = Column(String)
    dosage = Column(String)
    duration = Column(String)
    status = Column(String, default="active")
    consultation = relationship("Consultation", back_populates="medications")

Base.metadata.create_all(bind=engine)

# --- SECURITY ---
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def get_password_hash(password): return pwd_context.hash(password)
def verify_password(plain, hashed): return pwd_context.verify(plain, hashed)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# --- UTILS ---
def generate_patient_id():
    digits = ''.join(random.choices(string.digits, k=5))
    return f"PAT-{digits}"

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None: raise HTTPException(status_code=401)
    except JWTError: raise HTTPException(status_code=401)
    user = db.query(User).filter(User.email == email).first()
    if user is None: raise HTTPException(status_code=401)
    return user

# --- SCHEMAS ---
class PatientCreate(BaseModel):
    name: str
    phone: str
    dob: str
    gender: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str

# --- API ROUTES ---
app = FastAPI(title="Longitudinal Health AI Backend")

@app.post("/auth/register")
def register(user_data: dict, db: Session = Depends(get_db)):
    hashed_pwd = get_password_hash(user_data['password'])
    new_user = User(
        email=user_data['email'], 
        phone=user_data.get('phone'), 
        password_hash=hashed_pwd, 
        role=user_data['role'],
        patient_id=user_data.get('patient_id')
    )
    db.add(new_user)
    db.commit()
    return {"success": True, "message": "User registered"}

@app.post("/auth/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect credentials")
    
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer", "role": user.role}

# --- PATIENT ROUTES ---
@app.post("/patients/")
def create_patient(patient: PatientCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "ROLE_DOCTOR": raise HTTPException(status_code=403)
    p_id = generate_patient_id()
    db_patient = Patient(**patient.model_dump(), patient_id=p_id)
    db.add(db_patient)
    db.commit()
    return {"success": True, "data": db_patient}

@app.get("/patients/search")
def search_patients(q: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "ROLE_DOCTOR": raise HTTPException(status_code=403)
    results = db.query(Patient).filter(
        (Patient.name.contains(q)) | (Patient.phone.contains(q)) | (Patient.patient_id.contains(q))
    ).all()
    return {"success": True, "data": results}

@app.get("/patients/{patient_id}/timeline")
def get_timeline(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Role check: Doctor can see anyone, Patient only themselves
    if current_user.role == "ROLE_PATIENT" and current_user.patient_id != patient_id:
        raise HTTPException(status_code=403)
    
    consults = db.query(Consultation).filter(Consultation.patient_id == patient_id).order_by(Consultation.date.desc()).all()
    timeline = []
    for c in consults:
        timeline.append({
            "date": c.date,
            "consultation_id": c.consultation_id,
            "diagnoses": [d.diagnosis_name for d in c.diagnoses],
            "medications": [m.medicine_name for m in c.medications]
        })
    return {"success": True, "data": timeline}

# --- CONSULTATION ROUTES ---
@app.post("/consultations/")
def create_consultation(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "ROLE_DOCTOR": raise HTTPException(status_code=403)
    new_con = Consultation(patient_id=patient_id, doctor_id=current_user.user_id)
    db.add(new_con)
    db.commit()
    db.refresh(new_con)
    return {"success": True, "data": {"consultation_id": new_con.consultation_id}}

@app.post("/consultations/{id}/upload-audio")
async def upload_audio(id: int, file: UploadFile = File(...)):
    file_path = f"uploads/{id}_{file.filename}"
    os.makedirs("uploads", exist_ok=True)
    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())
    # Update DB URL logic here
    return {"success": True, "url": file_path}

@app.post("/consultations/{id}/process")
def process_ai(id: int, db: Session = Depends(get_db)):
    consultation = db.query(Consultation).filter(Consultation.consultation_id == id).first()
    
    # MOCK AI RESPONSE (In production, call Gemini API here)
    mock_json = {
        "symptoms": ["chronic cough", "chest tightness"],
        "diagnosis": "Bronchitis",
        "severity": "Moderate",
        "medications": [{"name": "Albuterol", "dosage": "2 puffs", "duration": "5 days"}],
        "soap_note": {"subjective": "Patient reports cough.", "objective": "Wheezing noted.", "assessment": "Acute bronchitis.", "plan": "Inhaler prescribed."},
        "doctor_summary": "Patient has bronchitis symptoms. Prescribed inhaler.",
        "patient_summary": "You have a lung infection. Use the inhaler twice a day."
    }
    
    # Store Diagnosis
    db_diag = Diagnosis(consultation_id=id, diagnosis_name=mock_json['diagnosis'], severity=mock_json['severity'])
    db.add(db_diag)
    
    # Store Medications
    for med in mock_json['medications']:
        db_med = Medication(consultation_id=id, medicine_name=med['name'], dosage=med['dosage'], duration=med['duration'])
        db.add(db_med)
        
    # Update Consultation
    consultation.doctor_summary = mock_json['doctor_summary']
    consultation.patient_summary = mock_json['patient_summary']
    consultation.soap_note = str(mock_json['soap_note'])
    
    db.commit()
    return {"success": True, "message": "AI Processing complete"}

# --- INSIGHTS ---
@app.get("/patients/{patient_id}/insights")
def get_insights(patient_id: str, db: Session = Depends(get_db)):
    # Logic: Find symptoms/diagnoses within 90 days
    consults = db.query(Consultation).filter(Consultation.patient_id == patient_id).all()
    diags = db.query(Diagnosis).join(Consultation).filter(Consultation.patient_id == patient_id).all()
    
    insights = []
    # Simplified pattern detection
    if len(diags) >= 2:
        names = [d.diagnosis_name for d in diags]
        most_common = max(set(names), key=names.count)
        if names.count(most_common) >= 2:
            insights.append({
                "type": "recurring",
                "message": f"Recurring pattern of {most_common} detected.",
                "severity": "moderate"
            })
            
    return {"success": True, "data": insights}
@app.get("/")
def read_root():
    return {
        "success": True, 
        "message": "Medisync AI Backend is Online", 
        "documentation": "/docs"
    }
# --- SEED SCRIPT ---
@app.on_event("startup")
def seed_data():
    db = SessionLocal()
    if not db.query(User).filter(User.email == "doctor@test.com").first():
        # Create Doctor
        doc = User(email="doctor@test.com", password_hash=get_password_hash("password"), role="ROLE_DOCTOR")
        db.add(doc)
        # Create Patient
        p_id = "PAT-12345"
        pat = Patient(patient_id=p_id, name="John Doe", phone="1234567890", dob="1990-01-01", gender="Male")
        db.add(pat)
        db.commit()
        print("Seed data created: doctor@test.com / password")
    db.close()