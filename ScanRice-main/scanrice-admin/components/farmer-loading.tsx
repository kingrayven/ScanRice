"use client"

export const FarmerLoading = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
      <div className="text-center space-y-8">
        {/* Farmer with moving arm */}
        <div className="relative">
          <div className="text-6xl mb-2">👨‍🌾</div>
        </div>
        
        {/* Growing rice field */}
        <div className="flex justify-center space-x-1">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="flex flex-col items-center">
              <div 
                className="text-2xl mb-1"
                style={{
                  animation: `grow 2s ease-in-out infinite ${i * 0.3}s`
                }}
              >
                🌾
              </div>
              <div className="w-1 h-4 bg-green-300 rounded-full"></div>
            </div>
          ))}
        </div>
        
        <p className="text-green-800 font-medium text-lg">
          Growing your dashboard...
        </p>
        
        <style jsx>{`
          @keyframes planting {
            0% { transform: translate(0, 0) rotate(0deg); }
            50% { transform: translate(-10px, 5px) rotate(-10deg); }
            100% { transform: translate(0, 0) rotate(0deg); }
          }
          
          @keyframes grow {
            0% { opacity: 0; transform: scale(0.3); }
            50% { opacity: 1; transform: scale(1.1); }
            100% { opacity: 0.8; transform: scale(1); }
          }
          
          .animate-planting {
            animation: planting 1.5s ease-in-out infinite;
          }
        `}</style>
      </div>
    </div>
  )
}