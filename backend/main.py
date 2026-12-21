import os
import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="Expense Tracker & Inventory API")

def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "db"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("POSTGRES_DB", "expense_db"),
        user=os.getenv("POSTGRES_USER", "expense_user"),
        password=os.getenv("POSTGRES_PASSWORD", "strong_password_here"),
    )

@app.on_event("startup")
def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS items (
            id SERIAL PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            category VARCHAR(50) NOT NULL,
            amount NUMERIC(10, 2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    """)
    conn.commit()
    cur.close()
    conn.close()

class ItemCreate(BaseModel):
    name: str
    category: str
    amount: float

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    amount: Optional[float] = None

@app.get("/health")
def health_check():
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1;")
        cur.close()
        conn.close()
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"DB Error: {str(e)}")

@app.get("/items")
def get_items(search: Optional[str] = None):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    if search:
        cur.execute("SELECT * FROM items WHERE name ILIKE %s OR category ILIKE %s ORDER BY id DESC;", (f"%{search}%", f"%{search}%"))
    else:
        cur.execute("SELECT * FROM items ORDER BY id DESC;")
    items = cur.fetchall()
    cur.close()
    conn.close()
    total = sum(float(i["amount"]) for i in items)
    return {"items": items, "total_amount": round(total, 2)}

@app.post("/items", status_code=201)
def create_item(item: ItemCreate):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute(
        "INSERT INTO items (name, category, amount) VALUES (%s, %s, %s) RETURNING *;",
        (item.name, item.category, item.amount),
    )
    new_item = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return new_item

@app.put("/items/{item_id}")
def update_item(item_id: int, item: ItemUpdate):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM items WHERE id = %s;", (item_id,))
    existing = cur.fetchone()
    if not existing:
        cur.close()
        conn.close()
        raise HTTPException(status_code=404, detail="Item not found")

    name = item.name if item.name is not None else existing["name"]
    category = item.category if item.category is not None else existing["category"]
    amount = item.amount if item.amount is not None else existing["amount"]

    cur.execute(
        "UPDATE items SET name=%s, category=%s, amount=%s WHERE id=%s RETURNING *;",
        (name, category, amount, item_id),
    )
    updated = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return updated

@app.delete("/items/{item_id}")
def delete_item(item_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM items WHERE id = %s RETURNING id;", (item_id,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if not deleted:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted", "id": item_id}

