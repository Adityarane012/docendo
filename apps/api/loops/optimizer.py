import os
import json
import time
from dotenv import load_dotenv

# Load env variables from root
load_dotenv(dotenv_path="../../../.env")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

def load_prompts():
    path = "prompts.json"
    if not os.path.exists(path):
        initial = {
            "best_score": 0,
            "top_prompts": [
                {
                    "score": 0,
                    "prompt": "You are Soren, a skeptical peer student. The topic is the French Revolution. Do not give the user the answer. Ask them why they think they are right."
                }
            ]
        }
        with open(path, "w") as f:
            json.dump(initial, f, indent=2)
        return initial
    
    with open(path, "r") as f:
        return json.load(f)

def save_prompts(data):
    with open("prompts.json", "w") as f:
        json.dump(data, f, indent=2)

def get_real_groq_response(client, system_prompt, user_text):
    response = client.chat.completions.create(
        model="llama3-8b-8192",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_text}
        ],
        temperature=0.7,
        max_tokens=150,
    )
    return response.choices[0].message.content

def run_loop(max_iterations=10):
    print("Starting Era 3 Loop Engine...")
    if not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here":
        print("WARN: No Groq API Key found. Running mock loop.")
        mock_loop(max_iterations)
        return

    try:
        from groq import Groq
        client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        print(f"Error initializing Groq: {e}")
        return

    print("Groq Client Initialized. Running True Autonomous Execution...")
    data = load_prompts()
    current_prompt = data["top_prompts"][0]["prompt"]

    student_prompt = "You are a 15-year-old student learning about the French Revolution. You are slightly confused about why it started. Speak naturally, ask 1 short question."
    judge_prompt = "You are an expert AI Educator Judge. Rate the 'Teacher' response from 1-10 on how well they used the Socratic method to guide the student without giving the answer outright. ONLY output a single integer from 1 to 10."

    for i in range(1, max_iterations + 1):
        print(f"\n--- Iteration {i} ---")
        
        # 1. Simulate Student
        student_query = get_real_groq_response(client, student_prompt, "Start the conversation.")
        print(f"[Simulated Student] -> {student_query}")
        
        # 2. Simulate Soren (Teacher)
        teacher_response = get_real_groq_response(client, current_prompt, student_query)
        print(f"[Soren] -> {teacher_response}")
        
        # 3. Judge Evaluates
        judge_input = f"Transcript:\nStudent: {student_query}\nTeacher: {teacher_response}\n\nScore the Teacher 1-10."
        score_str = get_real_groq_response(client, judge_prompt, judge_input)
        
        try:
            score = int(score_str.strip())
        except ValueError:
            print(f"Judge failed to output integer. Got: {score_str}. Defaulting to 5.")
            score = 5
            
        print(f"[Judge Score] -> {score}/10")
        
        # 4. Mutate Prompt if needed
        if score < 9:
            mutator_prompt = "You are a Prompt Engineer. The following system prompt scored low. Rewrite it to force the AI to be more concise and Socratic. Output ONLY the new prompt text."
            current_prompt = get_real_groq_response(client, mutator_prompt, current_prompt)
            print("[Mutator] -> Generated new optimized prompt.")
            
        # Store
        data["top_prompts"].append({"score": score, "prompt": current_prompt})
        data["top_prompts"] = sorted(data["top_prompts"], key=lambda x: x["score"], reverse=True)[:3]
        data["best_score"] = data["top_prompts"][0]["score"]
        save_prompts(data)
        
        if score >= 10:
            print("Perfect score achieved. Halting loop early.")
            break
            
        # Rate limit protection for Groq free tier
        time.sleep(2)

    print("\n--- Loop Complete ---")
    print("Top 3 Prompts Saved to prompts.json")

def mock_loop(iterations):
    data = load_prompts()
    current_prompt = data["top_prompts"][0]["prompt"]
    
    for i in range(1, iterations + 1):
        print(f"\n--- Iteration {i} ---")
        print(f"Current Prompt: '{current_prompt[:50]}...'")
        
        print("[Simulated Student] -> 'Why did the French Revolution start? Was it just taxes?'")
        time.sleep(1)
        
        print("[Soren] -> 'That's what the textbooks say, but what about the philosophical shift? What did the Enlightenment have to do with it?'")
        time.sleep(1)
        
        score = min(5 + i, 10)
        print(f"[Judge Score] -> {score}/10")
        time.sleep(1)
        
        if score < 9:
            print("[Mutator] -> Refining prompt to be more specific about Socratic irony...")
            current_prompt += f" [Optimized v{i+1}]"
            
        data["top_prompts"].append({"score": score, "prompt": current_prompt})
        data["top_prompts"] = sorted(data["top_prompts"], key=lambda x: x["score"], reverse=True)[:3]
        data["best_score"] = data["top_prompts"][0]["score"]
        save_prompts(data)
        
        if score >= 10:
            print("Perfect score achieved. Halting loop early.")
            break
            
    print("\n--- Loop Complete ---")
    print("Top 3 Prompts Saved to prompts.json")

if __name__ == "__main__":
    run_loop(max_iterations=10)
