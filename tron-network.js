// Optional online multiplayer configuration. The game works on direct connections
// without a relay. For reliable connections across different networks, add a TURN
// service you control. For a hosted game, obtain short-lived TURN credentials from
// your backend; do not publish permanent private credentials in this file.
window.TRON_NETWORK = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' }
      // Add your provider's TURN settings here, for example:
      // ,{ urls: ['turn:YOUR_HOST:3478', 'turns:YOUR_HOST:443?transport=tcp'],
      //    username: 'YOUR_USERNAME', credential: 'YOUR_TEMPORARY_CREDENTIAL' }
    ]
  }
};
