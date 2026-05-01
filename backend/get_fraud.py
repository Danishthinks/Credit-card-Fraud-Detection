import pandas as pd
import json

# 1. Load your testing dataset
df = pd.read_csv('fraudTest.csv') # Update path if needed

# 2. Filter for ONLY actual fraudulent transactions
fraud_cases = df[df['is_fraud'] == 1]

# 3. Select the first fraud row and extract only our specific features
features = ['cc_num', 'amt', 'zip', 'lat', 'long', 'city_pop', 'unix_time', 'merch_lat', 'merch_long']
real_fraud_data = fraud_cases.iloc[0][features].to_dict()

# 4. Print it as a nicely formatted JSON block
print(json.dumps(real_fraud_data, indent=2))