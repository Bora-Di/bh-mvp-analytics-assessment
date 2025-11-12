#!/bin/bash

echo "Testing Analytics API..."

echo "1. Dashboard stats:"
curl -s http://localhost:3000/api/analytics/dashboard | jq .

echo -e "\n2. Create user:"
curl -s -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"test@company.com","planType":"basic"}' | jq .

echo -e "\n3. User analytics:"
curl -s http://localhost:3000/api/users/analytics | jq .

echo -e "\n4. Track event:"
curl -s -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"eventType":"page_view","eventData":{"page":"/home"},"sessionId":"sess_test"}' | jq .

echo -e "\n5. Events by type:"
curl -s "http://localhost:3000/api/events?type=page_view&userId=1" | jq .

echo -e "\n6. Top events:"
curl -s "http://localhost:3000/api/events/top?limit=5" | jq .

echo -e "\n7. Generate user activity report:"
curl -s -X POST http://localhost:3000/api/reports/generate \
  -H "Content-Type: application/json" \
  -d '{"reportType":"user_activity","userId":1,"dateRange":"7d"}' | jq .

echo -e "\n8. Process event with business logic:"
curl -s -X POST http://localhost:3000/api/events/process \
  -H "Content-Type: application/json" \
  -d '{"eventType":"page_view","rawData":{"page":"/home","duration":30},"userId":1,"sessionId":"sess_test"}' | jq .

echo -e "\n9. Calculate retention metrics:"
curl -s "http://localhost:3000/api/analytics/metrics/retention" | jq .

echo -e "\n10. Execute report:"
curl -s "http://localhost:3000/api/reports/1/execute" | jq .

echo -e "\n11. User metrics:"
curl -s "http://localhost:3000/api/analytics/user_metrics/1?metric_type=page_view" | jq .

echo -e "\n12. Retention analysis:"
curl -s "http://localhost:3000/api/analytics/retention_analysis?start_date=2024-01-01&end_date=2024-01-31" | jq .