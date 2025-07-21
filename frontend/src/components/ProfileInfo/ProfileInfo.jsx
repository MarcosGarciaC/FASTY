import React, { useContext } from 'react'
import './ProfileInfo'
import StoreContext from '../../context/StoreContext.jsx'
const ProfileInfo = () => {
  const {url, token} = useContext(StoreContext)
  return (
    <div>
      
    </div>
  )
}


export default ProfileInfo
