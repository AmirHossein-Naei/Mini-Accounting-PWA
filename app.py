import json

from flask import Flask, request, jsonify, render_template, make_response
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from pywebpush import webpush

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///accounting.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

subscription = None

class Record(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    type = db.Column(db.String(10), nullable=False)  # income | expense
    title = db.Column(db.String(100))
    amount = db.Column(db.Float, nullable=False)

with app.app_context():
    db.create_all()


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/records', methods=['POST', 'GET'])
def records_route():
    if request.method == "GET":
        records = Record.query.order_by(Record.id.desc()).all()
        # تبدیل رکوردها به لیست دیکشنری
        records_list = [
            {
                "id": r.id,
                "type": r.type,
                "title": r.title,
                "amount": r.amount
            } for r in records
        ]
        return jsonify(records_list)

    elif request.method == "POST":
        data = request.json
        record = Record(
            type=data['type'],
            title=data.get('title', ''),
            amount=float(data['amount'])
        )
        db.session.add(record)
        db.session.commit()


        webpush(
            subscription_info= subscription,
            data= json.dumps({
                "title": "New Record Added",
                "body": f"{record.type.capitalize()} of {record.amount} added.",
                "icon": "/static/icon.png",
            }),
            vapid_private_key = "private_key.pem",
            vapid_claims = {
                "sub":"mailto:info@naei.ir"
            }
        )

        return jsonify({"status": "ok"}), 201

@app.route('/records/<int:record_id>', methods=['DELETE'])
def delete_record(record_id):
    record = Record.query.get_or_404(record_id)
    db.session.delete(record)
    db.session.commit()
    return jsonify({"status": "deleted"}), 200


@app.route('/summary', methods=['GET'])
def summary():
    income = db.session.query(db.func.sum(Record.amount))\
        .filter(Record.type == 'income').scalar() or 0

    expense = db.session.query(db.func.sum(Record.amount))\
        .filter(Record.type == 'expense').scalar() or 0

    return jsonify({
        "income": income,
        "expense": expense,
        "balance": income - expense
    })

@app.route('/service-worker.js')
def service_worker():
    response = make_response(open('service-worker.js','rb').read())
    response.headers['Content-Type'] = 'application/javascript'
    return response




@app.route('/subscribe', methods=['POST'])
def subscribe():
    global subscription

    sub = request.json
    subscription = sub

    print(f"New subscription: {sub}")

    return jsonify({"status": "subscribed"}), 201





if __name__ == '__main__':
    app.run(debug=True)
