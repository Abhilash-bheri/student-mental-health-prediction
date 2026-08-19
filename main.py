from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import joblib

app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],      
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)




model = joblib.load("studnet mental health.pkl")



class StudentData(BaseModel):
    Age: int
    Gender: str
    Academic_Level: str
    Most_Used_Platform: str
    Purpose_Of_Use: str
    Avg_Daily_Usage_Hours: float
    Daily_Unlocks: int
    Study_Hours: float
    Physical_Activity_Hours: float
    Sleep_Hours_Per_Night: float
    Stress_Level: str

class PredictionResponse(BaseModel):
    Predicted_mental_health_score: float




@app.get("/")
def greet():
    return {
        "message": "Student Mental Health Prediction API is running"
    }




@app.post("/send", response_model=PredictionResponse)
def send(data: StudentData):

    user_i = pd.DataFrame({
        "Age": [data.Age],
        "Gender": [data.Gender],
        "Academic_Level": [data.Academic_Level],
        "Most_Used_Platform": [data.Most_Used_Platform],
        "Purpose_Of_Use": [data.Purpose_Of_Use],
        "Avg_Daily_Usage_Hours": [data.Avg_Daily_Usage_Hours],
        "Daily_Unlocks": [data.Daily_Unlocks],
        "Study_Hours": [data.Study_Hours],
        "Physical_Activity_Hours": [data.Physical_Activity_Hours],
        "Sleep_Hours_Per_Night": [data.Sleep_Hours_Per_Night],
        "Stress_Level": [data.Stress_Level]
    })

    result = model.predict(user_i)[0]
    print(result)
    return PredictionResponse(
        Predicted_mental_health_score=round(float(result), 2)
    )