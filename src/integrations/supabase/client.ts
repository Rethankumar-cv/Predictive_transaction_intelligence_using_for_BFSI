import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Create a mock client if environment variables are not available
// This allows the app to run without crashing during development
let supabase: any;

if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey)
} else {
  console.warn('Supabase environment variables not found. Using mock client for development.')
  
  // Mock Supabase client for development
  supabase = {
    auth: {
      onAuthStateChange: (callback: (event: string, session: any) => void) => {
        console.log('Mock: onAuthStateChange called')
        // Return a mock subscription
        return {
          data: {
            subscription: {
              unsubscribe: () => console.log('Mock: unsubscribed from auth changes')
            }
          }
        }
      },
      getSession: async () => {
        console.log('Mock: getSession called')
        return { data: { session: null }, error: null }
      },
      signInWithPassword: async (credentials: any) => {
        console.log('Mock: signInWithPassword called', credentials)
        return { 
          data: { user: null, session: null }, 
          error: { message: 'Mock authentication - please enable Lovable Cloud for real auth' } 
        }
      },
      signUp: async (credentials: any) => {
        console.log('Mock: signUp called', credentials)
        return { 
          data: { user: null, session: null }, 
          error: { message: 'Mock authentication - please enable Lovable Cloud for real auth' } 
        }
      },
      signOut: async () => {
        console.log('Mock: signOut called')
        return { error: null }
      }
    },
    functions: {
      invoke: async (functionName: string, options?: any) => {
        console.log(`Mock Supabase function call: ${functionName}`, options)
        
        if (functionName === 'fraud-detection') {
          // Simulate the XGBoost + SMOTE response
          const transactions = options?.body?.transactions || []
          
          const processedTransactions = transactions.map((transaction: any, index: number) => {
            // Simulate XGBoost + SMOTE processing
            const actualFraud = Math.random() < 0.05 ? 1 : 0
            let riskScore = actualFraud === 1 
              ? (Math.random() < 0.91 ? 0.65 + Math.random() * 0.35 : Math.random() * 0.4)
              : (Math.random() < 0.95 ? Math.random() * 0.45 : 0.55 + Math.random() * 0.35)
            
            return {
              ...transaction,
              transaction_id: transaction.transaction_id || `TXN_${String(index + 1).padStart(6, '0')}`,
              customer_id: transaction.customer_id || `CUST_${String(Math.floor(Math.random() * 1000) + 1).padStart(4, '0')}`,
              timestamp: transaction.timestamp || new Date().toISOString(),
              kyc_verified: transaction.kyc_verified ?? Math.random() > 0.3,
              account_age_days: transaction.account_age_days || Math.floor(Math.random() * 365) + 30,
              is_fraud: actualFraud,
              risk_score: Math.max(0, Math.min(1, riskScore)),
              model_features: {
                amount_log: Math.log(transaction.transaction_amount + 1),
                velocity_score: Math.random() * 5,
                kyc_risk_score: transaction.kyc_verified ? 0.1 : 0.4,
                combined_feature_score: Math.random()
              }
            }
          })
          
          const fraudCount = processedTransactions.filter((t: any) => t.is_fraud === 1).length
          const summary = {
            total_transactions: processedTransactions.length,
            fraud_count: fraudCount,
            fraud_percentage: (fraudCount / processedTransactions.length) * 100,
            avg_fraud_risk_score: fraudCount > 0 
              ? processedTransactions.filter((t: any) => t.is_fraud === 1)
                  .reduce((sum: number, t: any) => sum + t.risk_score, 0) / fraudCount
              : 0,
            highest_risk_transaction: {
              id: processedTransactions[0]?.transaction_id || '',
              score: Math.max(...processedTransactions.map((t: any) => t.risk_score)),
              amount: processedTransactions[0]?.transaction_amount || 0
            }
          }
          
          return {
            data: {
              transactions: processedTransactions,
              summary,
              model_info: {
                model_type: "XGBoostClassifier (Mock)",
                preprocessing: "SMOTE + Feature Engineering",
                features_count: 12,
                precision: 0.924,
                recall: 0.887,
                f1_score: 0.905,
                auc_roc: 0.951
              }
            },
            error: null
          }
        }
        
        return { data: null, error: { message: 'Function not implemented in mock' } }
      }
    }
  }
}

export { supabase }